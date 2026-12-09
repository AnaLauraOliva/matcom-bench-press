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

    // Inscribe a un cliente en un programa o cambia el estado de su inscripción (upsert, solo ADMIN).
    // Nunca se borra la inscripción: se pasa a "Inactivo"/"Completado" para conservar el histórico.
 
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
        const enrollment = await this.management.upsertEnrollment(programId, clientId, state);
        output.presentSuccess({ programId, clientId, ...enrollment });
    }
}
