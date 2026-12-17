import type { IRoutinePerformanceFilters } from "../../../../domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    IRoutineAccessCheckRecord,
    IRoutinePerformanceDataSource,
    IRoutinePerformanceRoutineRecord,
    IRoutinePerformanceSessionRecord,
} from "../../../../interfaces/data-sources/reports/routine-performance-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

function clientVisibilityWhere(
    scope: SessionAccessScope,
): Prisma.ClientWhereInput {
    switch (scope.kind) {
        case "all":
            return {};
        case "client":
            return { idClient: scope.idClient };
        case "programs":
            return {
                programEnrollments: {
                    some: { program: accessiblePrograms(scope) },
                },
            };
    }
}

/** Implementación Prisma del reporte de desempeño por rutina e intensidad. */
export class PrismaRoutinePerformanceDataSource
    implements IRoutinePerformanceDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async programExists(idProgram: number): Promise<boolean> {
        return (
            (await this.prisma.trainingProgram.count({ where: { idProgram } })) > 0
        );
    }

    async hasProgramAccess(
        scope: SessionAccessScope,
        idProgram: number,
    ): Promise<boolean> {
        if (scope.kind === "all" || scope.kind === "client") return true;
        return (
            (await this.prisma.trainingProgram.count({
                where: { idProgram, ...accessiblePrograms(scope) },
            })) > 0
        );
    }

    async checkRoutineAccess(
        actor: IUserActor,
        idRoutine: number,
    ): Promise<IRoutineAccessCheckRecord> {
        const row = await this.prisma.routine.findUnique({
            where: { idRoutine },
            select: {
                idRoutine: true,
                assignedRoutines: {
                    where: { idClient: actor.idUser },
                    select: { idClient: true },
                },
                routineBelongProgram: {
                    select: {
                        trainingProgram: {
                            select: {
                                generateRoutinePermission: {
                                    where: { idTrainer: actor.idUser },
                                    select: { idTrainer: true },
                                },
                                validateRoutinePermission: {
                                    where: { idTrainer: actor.idUser },
                                    select: { idTrainer: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (row === null) {
            return {
                exists: false,
                facts: {
                    isAssigned: false,
                    hasGenerationPermission: false,
                    hasValidationPermission: false,
                    hasValidationPermissionInAllPrograms: false,
                },
            };
        }

        return {
            exists: true,
            facts: {
                isAssigned: row.assignedRoutines.length > 0,
                hasGenerationPermission: row.routineBelongProgram.some(
                    (item) =>
                        item.trainingProgram.generateRoutinePermission.length > 0,
                ),
                hasValidationPermission: row.routineBelongProgram.some(
                    (item) =>
                        item.trainingProgram.validateRoutinePermission.length > 0,
                ),
                hasValidationPermissionInAllPrograms:
                    row.routineBelongProgram.length > 0 &&
                    row.routineBelongProgram.every(
                        (item) =>
                            item.trainingProgram.validateRoutinePermission.length > 0,
                    ),
            },
        };
    }

    async clientExistsInScope(
        scope: SessionAccessScope,
        idClient: number,
    ): Promise<boolean> {
        const count = await this.prisma.client.count({
            where: {
                AND: [
                    { idClient },
                    { user: { name: { not: null } } },
                    clientVisibilityWhere(scope),
                ],
            },
        });
        return count > 0;
    }

    async findRoutines(
        scope: SessionAccessScope,
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceRoutineRecord[]> {
        if (filters.programId !== undefined && filters.clientId !== undefined) {
            const enrolled = await this.prisma.programEnrollment.count({
                where: {
                    idClient: filters.clientId,
                    idProgram: filters.programId,
                },
            });
            if (enrolled === 0) return [];
        }

        const allowedProgramIds =
            scope.kind === "programs"
                ? await this.findAccessibleProgramIds(scope)
                : undefined;
        if (allowedProgramIds !== undefined && allowedProgramIds.length === 0) {
            return [];
        }

        const clientEnrolledProgramIds =
            scope.kind === "client"
                ? await this.findClientEnrolledProgramIds(scope.idClient)
                : undefined;

        const conditions: Prisma.RoutineWhereInput[] = [];

        if (filters.routineId !== undefined) {
            conditions.push({ idRoutine: filters.routineId });
        } else if (filters.clientId !== undefined) {
            conditions.push({
                assignedRoutines: { some: { idClient: filters.clientId } },
            });
        } else {
            conditions.push({
                OR: [
                    { validateRoutine: { is: { approved: true } } },
                    { assignedRoutines: { some: {} } },
                ],
            });
        }

        if (scope.kind === "client") {
            conditions.push({
                assignedRoutines: { some: { idClient: scope.idClient } },
            });
        } else if (allowedProgramIds !== undefined) {
            conditions.push({
                routineBelongProgram: {
                    some: { idProgram: { in: [...allowedProgramIds] } },
                },
            });
        }

        if (filters.programId !== undefined) {
            conditions.push({
                routineBelongProgram: {
                    some: { idProgram: filters.programId },
                },
            });
        }

        const rows = await this.prisma.routine.findMany({
            where: { AND: conditions },
            select: {
                idRoutine: true,
                name: true,
                routineBelongProgram: {
                    select: {
                        trainingProgram: {
                            select: { idProgram: true, name: true },
                        },
                    },
                    orderBy: { idProgram: "asc" },
                },
                includesExercises: {
                    select: {
                        idExercise: true,
                        exercise: {
                            select: {
                                idExercise: true,
                                name: true,
                                intensity: true,
                            },
                        },
                    },
                    orderBy: { idExercise: "asc" },
                },
            },
            orderBy: { idRoutine: "asc" },
        });

        const allowedSet =
            allowedProgramIds !== undefined ? new Set(allowedProgramIds) : null;
        const enrolledSet =
            clientEnrolledProgramIds !== undefined
                ? new Set(clientEnrolledProgramIds)
                : null;

        return rows.map((row) => ({
            idRoutine: row.idRoutine,
            name: row.name,
            programs: row.routineBelongProgram
                .map((item) => item.trainingProgram)
                .filter((program) => {
                    if (
                        filters.programId !== undefined &&
                        program.idProgram !== filters.programId
                    ) {
                        return false;
                    }
                    if (allowedSet !== null && !allowedSet.has(program.idProgram)) {
                        return false;
                    }
                    if (enrolledSet !== null && !enrolledSet.has(program.idProgram)) {
                        return false;
                    }
                    return true;
                }),
            exercises: row.includesExercises.map((item) => ({
                idExercise: item.exercise.idExercise,
                name: item.exercise.name,
                intensity: item.exercise.intensity,
            })),
        }));
    }

    async findSessions(
        scope: SessionAccessScope,
        routineIds: readonly number[],
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceSessionRecord[]> {
        if (routineIds.length === 0) return [];

        const allowedProgramIds =
            scope.kind === "programs"
                ? await this.findAccessibleProgramIds(scope)
                : undefined;
        if (allowedProgramIds !== undefined && allowedProgramIds.length === 0) {
            return [];
        }

        const conditions: Prisma.SessionWhereInput[] = [
            { idRoutine: { in: [...routineIds] } },
        ];

        if (filters.clientId !== undefined) {
            conditions.push({ idClient: filters.clientId });
        }
        if (filters.dateFrom !== undefined || filters.dateTo !== undefined) {
            conditions.push({
                date: {
                    ...(filters.dateFrom !== undefined
                        ? { gte: filters.dateFrom }
                        : {}),
                    ...(filters.dateTo !== undefined
                        ? { lte: filters.dateTo }
                        : {}),
                },
            });
        }
        if (filters.programId !== undefined) {
            conditions.push({
                assignedRoutine: {
                    client: {
                        programEnrollments: {
                            some: { idProgram: filters.programId },
                        },
                    },
                    routine: {
                        routineBelongProgram: {
                            some: { idProgram: filters.programId },
                        },
                    },
                },
            });
        }
        if (allowedProgramIds !== undefined) {
            conditions.push({
                assignedRoutine: {
                    client: {
                        programEnrollments: {
                            some: { idProgram: { in: [...allowedProgramIds] } },
                        },
                    },
                },
            });
        }

        const rows = await this.prisma.session.findMany({
            where: { AND: conditions },
            select: {
                idSession: true,
                idRoutine: true,
                idClient: true,
                sessionExercises: {
                    select: {
                        idExercise: true,
                        completed: true,
                        exercise: {
                            select: {
                                name: true,
                                intensity: true,
                            },
                        },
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
                                        exercise: {
                                            select: {
                                                name: true,
                                                intensity: true,
                                            },
                                        },
                                    },
                                    orderBy: { idExercise: "asc" },
                                },
                            },
                        },
                    },
                },
            },
            orderBy: [{ date: "asc" }, { idSession: "asc" }],
        });

        const allowedSet =
            allowedProgramIds !== undefined ? new Set(allowedProgramIds) : null;

        const records: IRoutinePerformanceSessionRecord[] = [];
        for (const row of rows) {
            const { client, routine } = row.assignedRoutine;
            if (allowedSet !== null) {
                const enrolled = new Set(
                    client.programEnrollments.map((item) => item.idProgram),
                );
                const sharesAllowedProgram = routine.routineBelongProgram.some(
                    ({ idProgram }) =>
                        enrolled.has(idProgram) && allowedSet.has(idProgram),
                );
                if (!sharesAllowedProgram) continue;
            }

            // Se parte de todos los ejercicios de la rutina: el que no se reportó
            // en SessionExercise cuenta como no completado.
            const exercises = new Map(
                routine.includesExercises.map((item) => [
                    item.idExercise,
                    {
                        idExercise: item.idExercise,
                        exerciseName: item.exercise.name,
                        intensity: item.exercise.intensity,
                        completed: false,
                    },
                ]),
            );
            for (const item of row.sessionExercises) {
                exercises.set(item.idExercise, {
                    idExercise: item.idExercise,
                    exerciseName: item.exercise.name,
                    intensity: item.exercise.intensity,
                    completed: item.completed,
                });
            }

            records.push({
                idSession: row.idSession,
                idRoutine: row.idRoutine,
                idClient: row.idClient,
                clientName: client.user.name ?? "Desconocido",
                exercises: [...exercises.values()],
            });
        }

        return records;
    }

    private async findAccessibleProgramIds(
        scope: Extract<SessionAccessScope, { kind: "programs" }>,
    ): Promise<readonly number[]> {
        const rows = await this.prisma.trainingProgram.findMany({
            where: accessiblePrograms(scope),
            select: { idProgram: true },
        });
        return rows.map((row) => row.idProgram);
    }

    private async findClientEnrolledProgramIds(
        idClient: number,
    ): Promise<readonly number[]> {
        const rows = await this.prisma.programEnrollment.findMany({
            where: { idClient },
            select: { idProgram: true },
        });
        return rows.map((row) => row.idProgram);
    }
}
