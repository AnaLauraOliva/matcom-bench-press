import type { ITrainerProgram, ITrainerSummary } from "../../../domain/entities/trainers/trainer-summary.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";

export const TRAINER_SORT_FIELDS = ["name", "specialty", "registerDate"] as const;

export interface ITrainerFilters {
    readonly search?: string | undefined;
    readonly specialty?: string | undefined;
    // Entrenadores con algún permiso en este programa (junto con specialty = "especialidad por programa")
    readonly programId?: number | undefined;
    readonly isHeadTrainer?: boolean | undefined;
    readonly active?: boolean | undefined;
    readonly canGenerate?: boolean | undefined;
    readonly canValidate?: boolean | undefined;
    readonly sortBy?: (typeof TRAINER_SORT_FIELDS)[number] | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}
export const TRAINER_PROGRAM_SORT_FIELDS = [
    "programId",
    "name",
    "objective",
    "active",
    "canGenerate",
    "canValidate",
] as const;
export type TrainerProgramSortField =
    (typeof TRAINER_PROGRAM_SORT_FIELDS)[number];

export interface ITrainerProgramFilters {
    readonly canGenerate?: boolean | undefined;
    readonly canValidate?: boolean | undefined;
    readonly sortBy?: TrainerProgramSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}
export interface ITrainerPage {
    readonly items: ITrainerSummary[];
    readonly total: number;
}

// Contrato de lectura de entrenadores
export interface ITrainerGateway {
    findManyByScope(scope: MemberAccessScope, filters: ITrainerFilters): Promise<ITrainerPage>;
    // true si el entrenador existe y su cuenta no fue eliminada
    exists(trainerId: number): Promise<boolean>;
    findPrograms(trainerId: number, filters: ITrainerProgramFilters): Promise<ITrainerProgram[]>;
}
