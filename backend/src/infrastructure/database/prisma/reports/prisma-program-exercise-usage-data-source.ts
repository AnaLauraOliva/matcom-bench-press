import type {
    IProgramExerciseUsageDataSource,
    IProgramExerciseUsageRecord,
} from "../../../../interfaces/data-sources/reports/program-exercise-usage-data-source.js";
import type { PrismaClient } from "../prisma-client.js";

// Rutinas FINALES de un programa = rutinas del programa con validación aprobada
// (Validar_Rutina.aprobada = true). Las pendientes y las rechazadas no cuentan
export class PrismaProgramExerciseUsageDataSource
    implements IProgramExerciseUsageDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findByProgram(idProgram: number): Promise<IProgramExerciseUsageRecord> {
        const finalRoutines = {
            routineBelongProgram: { some: { idProgram } },
            validateRoutine: { is: { approved: true } },
        };

        // Inlcluye_Ejercicio tiene clave (ejercicio, rutina): cada rutina cuenta una sola vez
        const [totalFinalRoutines, usage] = await Promise.all([
            this.prisma.routine.count({ where: finalRoutines }),
            this.prisma.includesExercise.groupBy({
                by: ["idExercise"],
                where: { routine: { is: finalRoutines } },
                _count: { _all: true },
            }),
        ]);

        if (usage.length === 0) return { totalFinalRoutines, exercises: [] };

        const countById = new Map(
            usage.map((row) => [row.idExercise, row._count._all]),
        );
        const exercises = await this.prisma.exercise.findMany({
            where: { idExercise: { in: [...countById.keys()] } },
            select: {
                idExercise: true,
                name: true,
                intensity: true,
                classificationByMuscleGroups: {
                    select: { group: { select: { idGroup: true, name: true } } },
                },
            },
        });

        return {
            totalFinalRoutines,
            exercises: exercises.map((exercise) => ({
                idExercise: exercise.idExercise,
                name: exercise.name,
                intensity: exercise.intensity,
                muscleGroups: exercise.classificationByMuscleGroups.map(
                    ({ group }) => ({ idGroup: group.idGroup, name: group.name }),
                ),
                routinesCount: countById.get(exercise.idExercise) ?? 0,
            })),
        };
    }
}
