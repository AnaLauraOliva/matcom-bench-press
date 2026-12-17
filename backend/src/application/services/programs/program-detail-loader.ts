import { ITrainingProgramDetail } from "../../../domain/entities/programs/program-detail.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { ApplicationError } from "../../errors/shared/application-errors.js";
import { IProgramManagementGateway } from "../../gateways/programs/program-management-gateway.js";
import { ProgramAccessChecker } from "./program-access-checker.js";

export type ProgramDetailResult =
    | { loaded: true; detail: ITrainingProgramDetail }
    | { loaded: false; failure: ApplicationError };


    // Carga un programa respetando la política de acceso y le añade los grupos
    // musculares que cubre. Lo reutilizan get/create/update.
 
export class ProgramDetailLoader {
    constructor(
        private readonly checker: ProgramAccessChecker,
        private readonly management: IProgramManagementGateway,
    ) {}
    async load(actor: IUserActor, programId: number): Promise<ProgramDetailResult> {
        const access = await this.checker.check(actor, programId);
        if (!access.granted) return { loaded: false, failure: access.failure };
        const muscleGroups = await this.management.findMuscleGroupsByProgram(programId);
        return { loaded: true, detail: { ...access.program, muscleGroups } };
    }
}
