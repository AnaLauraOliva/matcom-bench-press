import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    IExerciseAbandonmentRecord,
    IExerciseAbandonmentReportDataSource,
    IExerciseAbandonmentReportQuery,
} from "../../../../interfaces/data-sources/reports/exercise-abandonment-report-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

const UNKNOWN_CREATOR = "Desconocido";

// Condición común para acotar rutinas/programas al alcance del actor y al
// programa solicitado (si lo hay).
function programLinkWhere(
    scope: SessionAccessScope,
    query: IExerciseAbandonmentReportQuery,
): Prisma.RoutineBelongProgramWhereInput {
    return {
        ...(query.programId !== undefined
            ? { idProgram: query.programId }
            : {}),
        ...(scope.kind === "programs"
            ? { trainingProgram: accessiblePrograms(scope) }
            : {}),
        // Un CLIENT solo ve los programas de las rutinas que tiene asignadas
        // activamente: así el reporte no revela programaciones de terceros.
        ...(scope.kind === "client"
            ? {
                  routine: {
                      assignedRoutines: {
                          some: {
                              idClient: scope.idClient,
                              state: "Activo",
                          },
                      },
                  },
              }
            : {}),
    };
}

/**
 * Calcula el universo del reporte de abandono:
 * - programas visibles para cada ejercicio,
 * - pares cliente-ejercicio de rutinas asignadas en estado Activo,
 * - última ejecución de cada par a partir de Sesion_Ejercicio.
 */
export class PrismaExerciseAbandonmentReportDataSource
    implements IExerciseAbandonmentReportDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findExercises(
        scope: SessionAccessScope,
        query: IExerciseAbandonmentReportQuery,
    ): Promise<readonly IExerciseAbandonmentRecord[]> {
        const linkWhere = programLinkWhere(scope, query);

        // Programas a los que pertenece cada ejercicio que entra en el reporte.
        const programLinks = await this.prisma.routineBelongProgram.findMany({
            where: linkWhere,
            select: {
                idProgram: true,
                trainingProgram: { select: { name: true } },
                routine: {
                    select: {
                        includesExercises: { select: { idExercise: true } },
                    },
                },
            },
        });

        const programsByExercise = new Map<number, Map<number, string>>();
        for (const link of programLinks) {
            for (const { idExercise } of link.routine.includesExercises) {
                const programs =
                    programsByExercise.get(idExercise) ??
                    new Map<number, string>();
                programs.set(link.idProgram, link.trainingProgram.name);
                programsByExercise.set(idExercise, programs);
            }
        }

        if (programsByExercise.size === 0) return [];

        // Asignaciones activas del alcance. El filtro por programa se aplica a
        // la rutina, no al ejercicio, para no perder rutinas compartidas.
        const assignmentWhere: Prisma.AssignedRoutineWhereInput = {
            state: "Activo",
        };
        // El CLIENT solo aporta sus propias asignaciones.
        if (scope.kind === "client") {
            assignmentWhere.idClient = scope.idClient;
        }
        if (query.programId !== undefined || scope.kind === "programs") {
            assignmentWhere.routine = {
                routineBelongProgram: { some: linkWhere },
            };
        }

        const assignments = await this.prisma.assignedRoutine.findMany({
            where: assignmentWhere,
            select: {
                idClient: true,
                routine: {
                    select: {
                        includesExercises: { select: { idExercise: true } },
                    },
                },
            },
        });

        // Pares cliente-ejercicio (un cliente cuenta una vez por ejercicio).
        const clientsByExercise = new Map<number, Set<number>>();
        for (const assignment of assignments) {
            for (const { idExercise } of assignment.routine.includesExercises) {
                if (!programsByExercise.has(idExercise)) continue;
                const clients =
                    clientsByExercise.get(idExercise) ?? new Set<number>();
                clients.add(assignment.idClient);
                clientsByExercise.set(idExercise, clients);
            }
        }

        const exerciseIds = [...clientsByExercise.keys()];
        if (exerciseIds.length === 0) return [];

        const clientIds = [
            ...new Set(
                [...clientsByExercise.values()].flatMap((clients) => [
                    ...clients,
                ]),
            ),
        ];

        // Última ejecución por par cliente-ejercicio. Solo cuentan los
        // ejercicios marcados como completados en la sesión: un ejercicio
        // presente pero no completado no se considera realizado.
        const performances = await this.prisma.sessionExercise.findMany({
            where: {
                completed: true,
                idExercise: { in: exerciseIds },
                session: { idClient: { in: clientIds } },
            },
            select: {
                idExercise: true,
                session: { select: { idClient: true, date: true } },
            },
        });

        const lastPerformedByPair = new Map<string, Date>();
        for (const performance of performances) {
            const key = `${performance.session.idClient}:${performance.idExercise}`;
            const current = lastPerformedByPair.get(key);
            if (
                current === undefined ||
                performance.session.date.getTime() > current.getTime()
            ) {
                lastPerformedByPair.set(key, performance.session.date);
            }
        }

        const exercises = await this.prisma.exercise.findMany({
            where: { idExercise: { in: exerciseIds } },
            select: {
                idExercise: true,
                name: true,
                creator: {
                    select: {
                        idTrainer: true,
                        user: { select: { name: true } },
                    },
                },
            },
            orderBy: { idExercise: "asc" },
        });

        return exercises.map((exercise) => {
            const pairClients =
                clientsByExercise.get(exercise.idExercise) ?? new Set<number>();
            return {
                idExercise: exercise.idExercise,
                name: exercise.name,
                creator: {
                    idTrainer: exercise.creator.idTrainer,
                    name:
                        exercise.creator.user.name ?? UNKNOWN_CREATOR,
                },
                programs: [
                    ...(programsByExercise.get(exercise.idExercise)?.entries() ??
                        []),
                ]
                    .map(([idProgram, name]) => ({ idProgram, name }))
                    .sort((a, b) => a.idProgram - b.idProgram),
                pairs: [...pairClients]
                    .sort((a, b) => a - b)
                    .map((idClient) => ({
                        idClient,
                        lastPerformedDate:
                            lastPerformedByPair.get(
                                `${idClient}:${exercise.idExercise}`,
                            ) ?? null,
                    })),
            };
        });
    }
}
