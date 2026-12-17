import type {
    IRoutineCompositionDataSource,
    IRoutineCompositionRecord,
} from "../../../../interfaces/data-sources/routines/routine-composition-data-source.js";
import type { PrismaClient } from "../prisma-client.js";

// Lee, en una sola consulta, los ejercicios de cada rutina (Inlcluye_Ejercicio) y los
// programas a los que pertenece (Rutina_Pertenece_Programa) con los grupos que cubren
// (Programa_Cubre_Grupo)
export class PrismaRoutineCompositionDataSource
    implements IRoutineCompositionDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findByRoutineIds(
        idRoutines: readonly number[],
    ): Promise<readonly IRoutineCompositionRecord[]> {
        const ids = [...new Set(idRoutines)];
        if (ids.length === 0) return [];

        const rows = await this.prisma.routine.findMany({
            where: { idRoutine: { in: ids } },
            select: {
                idRoutine: true,
                includesExercises: { select: { idExercise: true } },
                routineBelongProgram: {
                    select: {
                        trainingProgram: {
                            select: {
                                idProgram: true,
                                name: true,
                                programCoversGroups: { select: { idGroup: true } },
                            },
                        },
                    },
                },
            },
        });

        return rows.map((row) => ({
            idRoutine: row.idRoutine,
            exerciseIds: row.includesExercises.map((link) => link.idExercise),
            programs: row.routineBelongProgram.map(({ trainingProgram }) => ({
                idProgram: trainingProgram.idProgram,
                name: trainingProgram.name,
                muscleGroupIds: trainingProgram.programCoversGroups.map(
                    (cover) => cover.idGroup,
                ),
            })),
        }));
    }
}
