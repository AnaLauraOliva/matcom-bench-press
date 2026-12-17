import { ITrainingProgram } from "../../../domain/entities/programs/training-program.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { IProgramAccessFacts } from "../../../domain/policies/programs/program-access-policy.js";

export const PROGRAM_SORT_FIELDS = [
    "programId",
    "name",
    "description",
    "objective",
    "active",
    "routineCount",
    "enrolledClientsCount",
    "attends",
] as const;
export type ProgramSortField = (typeof PROGRAM_SORT_FIELDS)[number];

export interface IProgramFilters {
    readonly search?: string;
    readonly active?: boolean;
    readonly canGenerate?: boolean;
    readonly canValidate?: boolean;
    readonly sortBy?: ProgramSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IProgramPagination {
    readonly page: number;
    readonly limit: number;
}

export interface IProgramPage {
    readonly programs: readonly ITrainingProgram[];
    readonly total: number;
}

export interface IProgramWithAccess {
    readonly program: ITrainingProgram;
    readonly facts: IProgramAccessFacts;
}

export interface IProgramGateway {
    findMany(
        actor: IUserActor,
        filters: IProgramFilters,
        pagination: IProgramPagination,
    ): Promise<IProgramPage>;
    findByIdWithAccess(
        actor: IUserActor,
        programId: number,
    ): Promise<IProgramWithAccess | null>;
}
