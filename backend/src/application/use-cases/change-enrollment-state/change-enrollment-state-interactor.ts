import { ClientAccessPolicy } from "../../../domain/policies/client-access-policy.js";
import { ClientAccessDeniedError, EnrollmentNotFoundError } from "../../errors/member-errors.js";
import { ClientNotFoundError, InactiveProgramError } from "../../errors/program-errors.js";
import type { IClientGateway } from "../../gateways/client-gateway.js";
import { toClientProgramEnrollmentResponse } from "../../models/client-response.js";
import type {
    IChangeEnrollmentStateInputBoundary,
    IChangeEnrollmentStateOutputBoundary,
    IChangeEnrollmentStateRequest,
} from "./change-enrollment-state-boundaries.js";

    // Cambia el estado de una inscripción existente (solo ADMIN). La "baja" es el estado Inactivo:
    // la inscripción no se borra, para conservar el histórico. Reactivar exige un programa activo.
 
export class ChangeEnrollmentStateInteractor implements IChangeEnrollmentStateInputBoundary {
    constructor(
        private readonly clients: IClientGateway,
        private readonly policy: ClientAccessPolicy,
    ) {}
    async execute(request: IChangeEnrollmentStateRequest, output: IChangeEnrollmentStateOutputBoundary): Promise<void> {
        const { actor, clientId, programId, state } = request;
        if (!this.policy.canManageEnrollments(actor.role)) {
            output.presentFailure(new ClientAccessDeniedError());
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
        if (state === "Activo" && !current.programActive) {
            output.presentFailure(new InactiveProgramError(programId));
            return;
        }
        const updated = await this.clients.updateEnrollmentState(clientId, programId, state);
        output.presentSuccess({ enrollment: toClientProgramEnrollmentResponse(updated) });
    }
}
