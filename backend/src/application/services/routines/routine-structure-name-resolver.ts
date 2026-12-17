import type { ExerciseGateway } from "../../gateways/exercises/exercise-gateway.js";
import type {
    Exercise,
    ExerciseIntensity,
} from "../../../domain/entities/exercises/exercise.js";
import type { IntensityLevel } from "../../../domain/entities/routines/intensity-level.js";
import type {
    IRoutineBlock,
    IRoutineStructureData,
} from "../../../domain/entities/routines/routine-structure.js";

// La estructura de MongoDB solo guarda el id del ejercicio. Este servicio
// completa el nombre y la intensidad consultando el banco de ejercicios en
// PostgreSQL, donde vive esa información.
const INTENSITY_LEVEL_MAP: Record<ExerciseIntensity, IntensityLevel> = {
    BAJA: "Bajo",
    MEDIA: "Medio",
    ALTA: "Alto",
};

export class RoutineStructureNameResolver {
    constructor(private readonly exercises: ExerciseGateway) {}

    async resolve(
        structure: IRoutineStructureData,
    ): Promise<IRoutineStructureData> {
        const ids = new Set<number>();
        collectExerciseIds(structure.blocks, ids);
        if (ids.size === 0) return structure;

        const exercises = await this.exercises.findByIds([...ids]);
        const exercisesById = new Map(
            exercises.map((exercise) => [exercise.id, exercise]),
        );

        return {
            ...structure,
            blocks: withExerciseData(structure.blocks, exercisesById),
        };
    }
}

function collectExerciseIds(
    blocks: readonly IRoutineBlock[],
    ids: Set<number>,
): void {
    for (const block of blocks) {
        for (const exercise of block.exercises) {
            ids.add(exercise.exerciseId);
        }
        collectExerciseIds(block.blocks, ids);
    }
}

function withExerciseData(
    blocks: readonly IRoutineBlock[],
    exercisesById: ReadonlyMap<number, Exercise>,
): IRoutineBlock[] {
    return blocks.map((block) => ({
        ...block,
        exercises: block.exercises.map((exercise) => {
            const resolved = exercisesById.get(exercise.exerciseId);
            return {
                ...exercise,
                exerciseName: resolved?.name ?? null,
                intensity: resolved
                    ? INTENSITY_LEVEL_MAP[resolved.intensity]
                    : exercise.intensity,
            };
        }),
        blocks: withExerciseData(block.blocks, exercisesById),
    }));
}
