import { ProgramAccessPolicy } from "../../../../domain/policies/programs/program-access-policy.js";
import { ProgramAccessDeniedError, ProgramNotFoundError } from "../../../errors/shared/application-errors.js";
import { MuscleGroupNotFoundError, ProgramNameAlreadyExistsError } from "../../../errors/programs/program-errors.js";
import { IProgramManagementGateway } from "../../../gateways/programs/program-management-gateway.js";
import { toProgramDetailResponse } from "../../../models/programs/program-detail-response.js";
import { ProgramDetailLoader } from "../../../services/programs/program-detail-loader.js";
import {
    IUpdateProgramInputBoundary,
    IUpdateProgramOutputBoundary,
    IUpdateProgramRequest,
} from "./update-program-boundaries.js";

    // Edita datos, grupos musculares y estado (activo/inactivo) de un programa (solo ADMIN).
    // No existe borrado físico: se desactiva para conservar el histórico (rutinas, inscripciones).
 
export class UpdateProgramInteractor implements IUpdateProgramInputBoundary {
    constructor(
        private readonly management: IProgramManagementGateway,
        private readonly policy: ProgramAccessPolicy,
        private readonly loader: ProgramDetailLoader,
    ) {}
    async execute(request: IUpdateProgramRequest, output: IUpdateProgramOutputBoundary): Promise<void> {
        const { actor, programId, changes } = request;
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }
        if (changes.name !== undefined && (await this.management.programNameExists(changes.name, programId))) {
            output.presentFailure(new ProgramNameAlreadyExistsError(changes.name));
            return;
        }
        if (changes.muscleGroupIds !== undefined) {
            const missing = await this.management.findMissingMuscleGroupIds(changes.muscleGroupIds);
            if (missing.length > 0) {
                output.presentFailure(new MuscleGroupNotFoundError());
                return;
            }
        }
        const updated = await this.management.updateProgram(programId, changes);
        if (!updated) {
            output.presentFailure(new ProgramNotFoundError());
            return;
        }
        const result = await this.loader.load(actor, programId);
        if (!result.loaded) {
            output.presentFailure(result.failure);
            return;
        }
        output.presentSuccess({ program: toProgramDetailResponse(result.detail) });
    }
}
