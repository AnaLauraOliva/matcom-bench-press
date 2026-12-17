import type {
    Exercise,
    ExerciseIntensity,
} from "../../../domain/entities/exercises/exercise.js";
import type { IntensityLevel } from "../../../domain/entities/routines/intensity-level.js";
import type {
    IManualRoutineBlockInput,
    IManualRoutineStructureInput,
} from "../../../domain/entities/routines/routine-generation.js";
import type {
    IRoutineBlock,
    IRoutineBlockExercises,
    IRoutineStructureData,
} from "../../../domain/entities/routines/routine-structure.js";

const INTENSITY_LEVEL_MAP: Readonly<
    Record<ExerciseIntensity, IntensityLevel>
> = {
    BAJA: "Bajo",
    MEDIA: "Medio",
    ALTA: "Alto",
};

/**
 * Convierte la estructura enviada por el entrenador al modelo de dominio. El
 * nombre y la intensidad de cada ejercicio se toman del banco de PostgreSQL,
 * nunca de lo que envíe el cliente.
 */
export function buildManualRoutineStructure(
    input: IManualRoutineStructureInput,
    exercisesById: ReadonlyMap<number, Exercise>,
): IRoutineStructureData {
    return {
        version: input.version,
        blocks: input.blocks.map((block) => toBlock(block, exercisesById)),
    };
}

function toBlock(
    block: IManualRoutineBlockInput,
    exercisesById: ReadonlyMap<number, Exercise>,
): IRoutineBlock {
    return {
        type: block.type,
        order: block.order,
        duration: block.duration,
        repetitions: block.repetitions,
        rest: block.rest,
        exercises: block.exercises.map((exercise) =>
            toBlockExercise(exercise, exercisesById),
        ),
        blocks: block.blocks.map((nested) => toBlock(nested, exercisesById)),
    };
}

function toBlockExercise(
    exercise: {
        readonly exerciseId: number;
        readonly order: number;
        readonly sets: number | null;
        readonly repetitions: number | null;
        readonly time: number | null;
    },
    exercisesById: ReadonlyMap<number, Exercise>,
): IRoutineBlockExercises {
    const bankExercise = exercisesById.get(exercise.exerciseId);
    if (bankExercise === undefined) {
        throw new Error(
            "El ejercicio no pertenece a la rutina.",
        );
    }
    return {
        exerciseId: exercise.exerciseId,
        exerciseName: bankExercise.name,
        order: exercise.order,
        sets: exercise.sets,
        repetitions: exercise.repetitions,
        time: exercise.time,
        intensity: INTENSITY_LEVEL_MAP[bankExercise.intensity],
    };
}
