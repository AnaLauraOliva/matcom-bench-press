import type { ExerciseGateway } from "../gateways/exercise-gateway.js";
import type {
    IRoutineBlock,
    IRoutineStructureData,
} from "../../domain/entities/routine-structure.js";

// La estructura de MongoDB solo guarda el id del ejercicio. Este servicio
// completa los nombres consultando el banco de ejercicios en PostgreSQL.
export class RoutineStructureNameResolver {
    constructor(private readonly exercises: ExerciseGateway) {}

    async resolve(
        structure: IRoutineStructureData,
    ): Promise<IRoutineStructureData> {
        const ids = new Set<number>();
        collectExerciseIds(structure.blocks, ids);
        if (ids.size === 0) return structure;

        const exercises = await this.exercises.findByIds([...ids]);
        const names = new Map(
            exercises.map((exercise) => [exercise.id, exercise.name]),
        );

        return {
            ...structure,
            blocks: withExerciseNames(structure.blocks, names),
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

function withExerciseNames(
    blocks: readonly IRoutineBlock[],
    names: ReadonlyMap<number, string>,
): IRoutineBlock[] {
    return blocks.map((block) => ({
        ...block,
        exercises: block.exercises.map((exercise) => ({
            ...exercise,
            exerciseName: names.get(exercise.exerciseId) ?? null,
        })),
        blocks: withExerciseNames(block.blocks, names),
    }));
}
