import type { IPerformanceFilters } from "../../../../domain/entities/reports/intensity-performance.js";
import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    IIntensityPerformanceDataSource,
    IPerformanceProgramRecord,
    IPerformanceSessionRecord,
} from "../../../../interfaces/data-sources/reports/intensity-performance-data-source.js";
import type { PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

export class PrismaIntensityPerformanceDataSource implements IIntensityPerformanceDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async programExists(idProgram: number): Promise<boolean> {
        return (await this.prisma.trainingProgram.count({ where: { idProgram } })) > 0;
    }

    async findPrograms(
        scope: SessionAccessScope,
        idProgram?: number,
    ): Promise<readonly IPerformanceProgramRecord[]> {
        // El análisis no está disponible para clientes
        if (scope.kind === "client") return [];
        return this.prisma.trainingProgram.findMany({
            where: {
                ...(idProgram !== undefined ? { idProgram } : {}),
                ...(scope.kind === "programs" ? accessiblePrograms(scope) : {}),
            },
            select: { idProgram: true, name: true },
            orderBy: { name: "asc" },
        });
    }

    async findSessions(
        idPrograms: readonly number[],
        { dateFrom, dateTo }: IPerformanceFilters,
    ): Promise<readonly IPerformanceSessionRecord[]> {
        if (idPrograms.length === 0) return [];
        const ids = [...idPrograms];

        const rows = await this.prisma.session.findMany({
            where: {
                date: {
                    ...(dateFrom !== undefined ? { gte: dateFrom } : {}),
                    ...(dateTo !== undefined ? { lte: dateTo } : {}),
                },
                assignedRoutine: {
                    routine: { routineBelongProgram: { some: { idProgram: { in: ids } } } },
                    client: { programEnrollments: { some: { idProgram: { in: ids } } } },
                },
            },
            select: {
                idClient: true,
                sessionExercises: {
                    select: {
                        idExercise: true,
                        completed: true,
                        exercise: { select: { intensity: true } },
                    },
                },
                assignedRoutine: {
                    select: {
                        client: {
                            select: {
                                user: { select: { name: true } },
                                programEnrollments: { select: { idProgram: true } },
                            },
                        },
                        routine: {
                            select: {
                                routineBelongProgram: { select: { idProgram: true } },
                                includesExercises: {
                                    select: {
                                        idExercise: true,
                                        exercise: { select: { intensity: true } },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        return rows.map((row) => {
            const { client, routine } = row.assignedRoutine;
            const enrolled = new Set(client.programEnrollments.map((e) => e.idProgram));

            // Se parte de todos los ejercicios de la rutina: el que no se reportó
            // cuenta como no completado 
            const exercises = new Map(
                routine.includesExercises.map((item) => [
                    item.idExercise,
                    { intensity: item.exercise.intensity, completed: false },
                ]),
            );
            for (const item of row.sessionExercises) {
                exercises.set(item.idExercise, {
                    intensity: item.exercise.intensity,
                    completed: item.completed,
                });
            }

            return {
                idClient: row.idClient,
                clientName: client.user.name ?? "Desconocido",
                idPrograms: routine.routineBelongProgram
                    .map((p) => p.idProgram)
                    .filter((id) => enrolled.has(id)),
                exercises: [...exercises.values()],
            };
        });
    }
}
