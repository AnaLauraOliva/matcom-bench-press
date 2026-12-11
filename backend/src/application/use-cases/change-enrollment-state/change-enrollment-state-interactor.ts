import { ClientAccessPolicy } from "../../../domain/policies/client-access-policy.js";
import {
    ClientAccessDeniedError,
    EnrollmentNotFoundError,
} from "../../errors/member-errors.js";
import {
    ClientNotFoundError,
    InactiveProgramError,
} from "../../errors/program-errors.js";
import {
    EnrollmentRequestAlreadyExistsError,
    EnrollmentRequestStateNotAllowedError,
} from "../../errors/enrollment-request-errors.js";
import type { IClientGateway } from "../../gateways/client-gateway.js";
import type { IEnrollmentRequestGateway } from "../../gateways/enrollment-request-gateway.js";
import { toClientProgramEnrollmentResponse } from "../../models/client-response.js";
import { toEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";
import type {
    IChangeEnrollmentStateInputBoundary,
    IChangeEnrollmentStateOutputBoundary,
    IChangeEnrollmentStateRequest,
} from "./change-enrollment-state-boundaries.js";

// Cambia el estado de una inscripción existente.
// ADMIN lo hace directamente. La "baja" es el estado Inactivo: la inscripción
// no se borra, para conservar el histórico. Reactivar exige un programa activo.
// CLIENT no modifica la inscripción: crea una solicitud pendiente que luego
// debe aceptar o rechazar un administrador.
export class ChangeEnrollmentStateInteractor implements IChangeEnrollmentStateInputBoundary {
    constructor(
        private readonly clients: IClientGateway,
        private readonly enrollmentRequests: IEnrollmentRequestGateway,
        private readonly policy: ClientAccessPolicy,
    ) {}

    async execute(
        request: IChangeEnrollmentStateRequest,
        output: IChangeEnrollmentStateOutputBoundary,
    ): Promise<void> {
        if (this.policy.canManageEnrollments(request.actor.role)) {
            await this.changeDirectly(request, output);
            return;
        }
        if (
            this.policy.canRequestEnrollmentChange(
                request.actor,
                request.clientId,
            )
        ) {
            await this.requestChange(request, output);
            return;
        }
        output.presentFailure(new ClientAccessDeniedError());
    }

    private async changeDirectly(
        request: IChangeEnrollmentStateRequest,
        output: IChangeEnrollmentStateOutputBoundary,
    ): Promise<void> {
        const { clientId, programId, state } = request;
        if (!(await this.clients.exists(clientId))) {
            output.presentFailure(new ClientNotFoundError(clientId));
            return;
        }
        const current = await this.clients.findEnrollment(clientId, programId);
        if (!current) {
            output.presentFailure(new EnrollmentNotFoundError(clientId, programId));
            return;
        }
        if (state === "Activo" && !current.programActive) {
            output.presentFailure(new InactiveProgramError(programId));
            return;
        }
        const updated = await this.clients.updateEnrollmentState(
            clientId,
            programId,
            state,
        );
        output.presentSuccess({
            enrollment: toClientProgramEnrollmentResponse(updated),
        });
    }

    // Solicitud de reasignación (Activo) o baja (Inactivo) de un cliente.
    private async requestChange(
        request: IChangeEnrollmentStateRequest,
        output: IChangeEnrollmentStateOutputBoundary,
    ): Promise<void> {
        const { clientId, programId, state } = request;
        if (state === "Completado") {
            output.presentFailure(new EnrollmentRequestStateNotAllowedError(state));
            return;
        }
        if (!(await this.clients.exists(clientId))) {
            output.presentFailure(new ClientNotFoundError(clientId));
            return;
        }
        const current = await this.clients.findEnrollment(clientId, programId);
        if (!current) {
            output.presentFailure(new EnrollmentNotFoundError(clientId, programId));
            return;
        }
        // Evita que se active la asignación de un programa inactivo
        if (state === "Activo" && !current.programActive) {
            output.presentFailure(new InactiveProgramError(programId));
            return;
        }
        if (await this.enrollmentRequests.exists(clientId, programId)) {
            output.presentFailure(
                new EnrollmentRequestAlreadyExistsError(clientId, programId),
            );
            return;
        }

        const type = state === "Activo" ? "REASIGNAR" : "DESASIGNAR";
        const created = await this.enrollmentRequests.create(
            clientId,
            programId,
            new Date(),
            type,
        );
        if (created === null) {
            output.presentFailure(
                new EnrollmentRequestAlreadyExistsError(clientId, programId),
            );
            return;
        }
        output.presentSuccess({ request: toEnrollmentRequestResponse(created) });
    }
}
