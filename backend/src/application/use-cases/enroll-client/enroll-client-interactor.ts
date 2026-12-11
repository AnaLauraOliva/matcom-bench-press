import { ProgramAccessPolicy } from "../../../domain/policies/program-access-policy.js";
import { ProgramAccessDeniedError } from "../../errors/application-errors.js";
import { ClientNotFoundError, InactiveProgramError } from "../../errors/program-errors.js";
import { EnrollmentRequestNotFoundError } from "../../errors/enrollment-request-errors.js";
import { IProgramManagementGateway } from "../../gateways/program-management-gateway.js";
import { ProgramAccessChecker } from "../../services/program-access-checker.js";
import {
    IEnrollClientInputBoundary,
    IEnrollClientOutputBoundary,
    IEnrollClientRequest,
} from "./enroll-client-boundaries.js";

// Acepta la solicitud de inscripción de un cliente en un programa (solo ADMIN).
// La solicitud pendiente es obligatoria; al inscribir se elimina de la base de datos.

export class EnrollClientInteractor implements IEnrollClientInputBoundary {
    constructor(
        private readonly management: IProgramManagementGateway,
        private readonly policy: ProgramAccessPolicy,
        private readonly checker: ProgramAccessChecker,
    ) {}
    async execute(request: IEnrollClientRequest, output: IEnrollClientOutputBoundary): Promise<void> {
        const { actor, programId, clientId, state } = request;
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError(programId));
            return;
        }
        const access = await this.checker.check(actor, programId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }
        if (state === "Activo" && !access.program.active) {
            output.presentFailure(new InactiveProgramError(programId));
            return;
        }
        if (!(await this.management.isActiveClient(clientId))) {
            output.presentFailure(new ClientNotFoundError(clientId));
            return;
        }
        const enrollment = await this.management.acceptEnrollmentRequest(
            programId,
            clientId,
            state,
        );
        if (enrollment === null) {
            output.presentFailure(
                new EnrollmentRequestNotFoundError(clientId, programId),
            );
            return;
        }
        output.presentSuccess({ programId, clientId, ...enrollment });
    }
}
