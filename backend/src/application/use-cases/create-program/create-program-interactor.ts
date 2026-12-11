import { ProgramAccessPolicy } from "../../../domain/policies/program-access-policy.js";
import { ProgramAccessDeniedError } from "../../errors/application-errors.js";
import { MuscleGroupNotFoundError, ProgramNameAlreadyExistsError } from "../../errors/program-errors.js";
import { IProgramManagementGateway } from "../../gateways/program-management-gateway.js";
import { toProgramDetailResponse } from "../../models/program-detail-response.js";
import { ProgramDetailLoader } from "../../services/program-detail-loader.js";
import {
    ICreateProgramInputBoundary,
    ICreateProgramOutputBoundary,
    ICreateProgramRequest,
} from "./create-program-boundaries.js";

// Alta de un programa de entrenamiento (solo ADMIN)
export class CreateProgramInteractor implements ICreateProgramInputBoundary {
    constructor(
        private readonly management: IProgramManagementGateway,
        private readonly policy: ProgramAccessPolicy,
        private readonly loader: ProgramDetailLoader,
    ) {}
    async execute(request: ICreateProgramRequest, output: ICreateProgramOutputBoundary): Promise<void> {
        const { actor, data } = request;
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }
        if (await this.management.programNameExists(data.name)) {
            output.presentFailure(new ProgramNameAlreadyExistsError(data.name));
            return;
        }
        const missing = await this.management.findMissingMuscleGroupIds(data.muscleGroupIds);
        if (missing.length > 0) {
            output.presentFailure(new MuscleGroupNotFoundError(missing));
            return;
        }
        const programId = await this.management.createProgram(data);
        const result = await this.loader.load(actor, programId);
        if (!result.loaded) {
            output.presentFailure(result.failure);
            return;
        }
        output.presentSuccess({ program: toProgramDetailResponse(result.detail) });
    }
}
