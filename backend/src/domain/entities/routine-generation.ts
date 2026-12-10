import type { ExerciseIntensity, ExerciseTypeName } from "./exercise.js";
import type { IRoutineStructureData } from "./routine-structure.js";
import type { IGenerationParameters } from "./routine-summary.js";

export const MIN_ROUTINE_EXERCISES = 1;
export const MAX_ROUTINE_EXERCISES = 50;
export const ROUTINE_NAME_MAX_LENGTH = 100;

export type TypeProportions = Readonly<Record<ExerciseTypeName, number>>;

export interface IGenerateRoutineInput {
    readonly name: string;
    readonly programIds: readonly number[];
    readonly muscleGroupIds: readonly number[];
    readonly exerciseCount: number;
    readonly typeProportions: TypeProportions;
    readonly intensity: ExerciseIntensity;
    readonly preferredExerciseIds: readonly number[];
}

export interface IProgramGenerationTarget {
    readonly id: number;
    readonly name: string;
    readonly active: boolean;
    readonly hasGenerationPermission: boolean;
    readonly muscleGroupIds: readonly number[];
}

export interface IGeneratedRoutinePlan {
    readonly name: string;
    readonly parameters: IGenerationParameters;
    readonly exerciseIds: readonly number[];
    readonly structure: IRoutineStructureData;
}
