import { BlockType } from "./block-types.js";
import { IntensityLevel } from "./instensity-level.js";

// Esquema de ejercicios en la base de datos documental
export interface IRoutineBlockExercises {
    readonly exerciseId: number;
    readonly exerciseName: string | null;
    readonly order: number;
    readonly sets: number | null;
    readonly repetitions: number | null;
    readonly time: number | null;
    readonly intensity: IntensityLevel;
}

export interface IRoutineBlock {
    readonly type: BlockType;
    readonly order: number;
    readonly duration: number | null;
    readonly repetitions: number | null;
    readonly rest: number | null;
    readonly exercises: readonly IRoutineBlockExercises[];
    readonly blocks: readonly IRoutineBlock[];
}

export interface IRoutineStructureData {
    readonly version: number;
    readonly blocks: readonly IRoutineBlock[];
}