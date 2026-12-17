import type { IProgramExerciseUsageGateway } from "../../../application/gateways/reports/program-exercise-usage-gateway.js";
import {
    EXERCISE_INTENSITIES,
    type ExerciseIntensity,
} from "../../../domain/entities/exercises/exercise.js";
import type { IProgramExerciseUsage } from "../../../domain/entities/reports/program-exercise-usage.js";
import type { IProgramExerciseUsageDataSource } from "../../data-sources/reports/program-exercise-usage-data-source.js";

export class ProgramExerciseUsageGatewayImpl
    implements IProgramExerciseUsageGateway
{
    constructor(private readonly dataSource: IProgramExerciseUsageDataSource) {}

    async findByProgram(programId: number): Promise<IProgramExerciseUsage> {
        const record = await this.dataSource.findByProgram(programId);
        return {
            totalFinalRoutines: record.totalFinalRoutines,
            usages: record.exercises.map((exercise) => ({
                exerciseId: exercise.idExercise,
                name: exercise.name,
                intensity: toIntensity(exercise.intensity),
                muscleGroups: exercise.muscleGroups.map((group) => ({
                    id: group.idGroup,
                    name: group.name,
                })),
                routinesCount: exercise.routinesCount,
            })),
        };
    }
}

// Un valor fuera del enum sería un dato corrupto (inesperado): se deja lanzar
function toIntensity(value: string): ExerciseIntensity {
    const found = EXERCISE_INTENSITIES.find((intensity) => intensity === value);
    if (!found) throw new Error(`Intensidad de ejercicio desconocida "${value}".`);
    return found;
}
