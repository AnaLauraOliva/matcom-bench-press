import { ProgramAccessPolicy } from "../../../domain/policies/program-access-policy.js";
import { ProgramAccessDeniedError } from "../../errors/application-errors.js";
import { ClientNotFoundError, InactiveProgramError } from "../../errors/program-errors.js";
import { IProgramManagementGateway } from "../../gateways/program-management-gateway.js";
import { ProgramAccessChecker } from "../../services/program-access-checker.js";
import {
    IEnrollClientInputBoundary,
    IEnrollClientOutputBoundary,
    IEnrollClientRequest,
} from "./enroll-client-boundaries.js";

// Inscribe a un cliente en un programa. La solicitud pendiente es opcional:
// si existe se elimina al inscribir y su tipo decide el estado final; si no
// existe, el cliente queda inscrito como Activo (el estado se puede indicar).
// Solo ADMIN puede gestionar inscripciones.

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
        // Sin estado explícito se inscribe como Activo, así que el programa
        // debe estar activo.
        const finalState = state ?? "Activo";
        if (finalState === "Activo" && !access.program.active) {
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
        output.presentSuccess({ programId, clientId, ...enrollment });
    }
}
