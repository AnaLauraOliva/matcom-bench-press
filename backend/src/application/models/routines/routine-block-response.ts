import type { BlockType } from "../../../domain/entities/routines/block-types.js";
import type { IntensityLevel } from "../../../domain/entities/routines/intensity-level.js";
import type {
    IRoutineBlock,
    IRoutineBlockExercises,
} from "../../../domain/entities/routines/routine-structure.js";

export interface IRoutineBlockExerciseResponse {
    readonly exerciseId: number;
    readonly exerciseName: string | null;
    readonly order: number;
    readonly sets: number | null;
    readonly repetitions: number | null;
    readonly time: number | null;
    readonly intensity: IntensityLevel;
}

export interface IRoutineBlockResponse {
    readonly type: BlockType;
    readonly order: number;
    readonly duration: number | null;
    readonly repetitions: number | null;
    readonly rest: number | null;
    readonly exercises: readonly IRoutineBlockExerciseResponse[];
    readonly blocks: readonly IRoutineBlockResponse[];
}

export function toRoutineBlockExerciseResponse(
    exercise: IRoutineBlockExercises,
): IRoutineBlockExerciseResponse {
    return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseName,
        order: exercise.order,
        sets: exercise.sets,
        repetitions: exercise.repetitions,
        time: exercise.time,
        intensity: exercise.intensity,
    };
}

export function toRoutineBlockResponse(
    block: IRoutineBlock,
): IRoutineBlockResponse {
    return {
        type: block.type,
        order: block.order,
        duration: block.duration,
        repetitions: block.repetitions,
        rest: block.rest,
        exercises: block.exercises.map(toRoutineBlockExerciseResponse),
        blocks: block.blocks.map(toRoutineBlockResponse),
    };
}
