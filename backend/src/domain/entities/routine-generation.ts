import type { BlockType } from "./block-types.js";
import type { ExerciseIntensity, ExerciseTypeName } from "./exercise.js";
import type { IRoutineStructureData } from "./routine-structure.js";
import type { IGenerationParameters } from "./routine-summary.js";

export const MIN_ROUTINE_EXERCISES = 1;
export const MAX_ROUTINE_EXERCISES = 50;
export const ROUTINE_NAME_MAX_LENGTH = 100;

// Cobertura mínima de los grupos musculares del programa que deben aportar los
// ejercicios elegidos a mano (salvo que la petición envíe force=true).
export const MIN_MANUAL_MUSCLE_COVERAGE = 0.7;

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

// ── Generación manual ───────────────────────────────────────────────────────

// Ejercicio tal como lo pide el entrenador dentro de un bloque. La estructura
// guardada en MongoDB solo persiste estos campos; el nombre y la intensidad se
// deducen del banco de ejercicios en PostgreSQL.
export interface IManualRoutineExerciseInput {
    readonly exerciseId: number;
    readonly order: number;
    readonly sets: number | null;
    readonly repetitions: number | null;
    readonly time: number | null;
}

export interface IManualRoutineBlockInput {
    readonly type: BlockType;
    readonly order: number;
    readonly duration: number | null;
    readonly repetitions: number | null;
    readonly rest: number | null;
    readonly exercises: readonly IManualRoutineExerciseInput[];
    readonly blocks: readonly IManualRoutineBlockInput[];
}

export interface IManualRoutineStructureInput {
    readonly version: number;
    readonly blocks: readonly IManualRoutineBlockInput[];
}

export interface IManualRoutineInput {
    readonly name: string;
    readonly programIds: readonly number[];
    readonly exerciseIds: readonly number[];
    readonly structure: IManualRoutineStructureInput;
    // Permite guardar la rutina aunque no se alcance la cobertura mínima.
    readonly force: boolean;
}
