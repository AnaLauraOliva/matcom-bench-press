import { ProgramAccessPolicy } from "../../../../domain/policies/programs/program-access-policy.js";
import { ProgramAccessDeniedError } from "../../../errors/shared/application-errors.js";
import { InvalidProgramPermissionError, TrainerNotFoundError } from "../../../errors/programs/program-errors.js";
import { IProgramManagementGateway } from "../../../gateways/programs/program-management-gateway.js";
import { ProgramAccessChecker } from "../../../services/programs/program-access-checker.js";
import {
    ISetTrainerPermissionsInputBoundary,
    ISetTrainerPermissionsOutputBoundary,
    ISetTrainerPermissionsRequest,
} from "./set-trainer-permissions-boundaries.js";

    // Fija (idempotente) si un entrenador puede generar y/o validar rutinas en un programa 
    // Con ambos en false se revoca todo permiso. Validar solo es posible para jefes de sala.
 
export class SetTrainerPermissionsInteractor implements ISetTrainerPermissionsInputBoundary {
    constructor(
        private readonly management: IProgramManagementGateway,
        private readonly policy: ProgramAccessPolicy,
        private readonly checker: ProgramAccessChecker,
    ) {}
    async execute(request: ISetTrainerPermissionsRequest, output: ISetTrainerPermissionsOutputBoundary): Promise<void> {
        const { actor, programId, trainerId, permissions } = request;
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }
        const access = await this.checker.check(actor, programId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }
        const trainer = await this.management.findTrainer(trainerId);
        if (!trainer) {
            output.presentFailure(new TrainerNotFoundError());
            return;
        }
        const grants = permissions.canGenerate || permissions.canValidate;
        if (grants && !trainer.active) {
            output.presentFailure(new InvalidProgramPermissionError("No se pueden otorgar permisos a un entrenador inactivo"));
            return;
        }
        if (permissions.canValidate && !trainer.isHeadTrainer) {
            output.presentFailure(new InvalidProgramPermissionError("Solo un jefe de sala puede validar rutinas"));
            return;
        }
        await this.management.setTrainerPermissions(programId, trainerId, permissions);
        output.presentSuccess({ programId, trainerId, ...permissions });
    }
}
