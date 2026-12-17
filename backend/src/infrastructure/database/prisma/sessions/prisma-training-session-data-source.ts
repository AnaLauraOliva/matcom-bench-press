import type { ISessionFilters } from "../../../../application/gateways/sessions/training-session-gateway.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    INewTrainingSessionRecordData,
    ITrainingSessionDataSource,
    ITrainingSessionRecord,
    ITrainingSessionRecordPage,
    ITrainingSessionWithAccessRecord,
} from "../../../../interfaces/data-sources/sessions/training-session-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

const sessionExerciseSelect = {
    idExercise: true,
    completed: true,
    notes: true,
    exercise: {
        select: {
            name: true,
        },
    },
} satisfies Prisma.SessionExerciseSelect;

const sessionSelect = {
    idSession: true,
    idClient: true,
    idRoutine: true,
    date: true,
    duration: true,
    observations: true,
    totalRoutineExercises: true,
    completionRate: true,
    sessionExercises: {
        select: sessionExerciseSelect,
        orderBy: { idExercise: "asc" as const },
    },
    assignedRoutine: {
        select: {
            client: {
                select: {
                    user: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
            routine: {
                select: {
                    name: true,
                    routineBelongProgram: {
                        select: {
                            trainingProgram: {
                                select: {
                                    idProgram: true,
                                    name: true,
                                },
                            },
                        },
                        orderBy: { idProgram: "asc" as const },
                    },
                },
            },
        },
    },
} satisfies Prisma.SessionSelect;

type SessionRow = Prisma.SessionGetPayload<{ select: typeof sessionSelect }>;

function toRecord(row: SessionRow): ITrainingSessionRecord {
    return {
        idSession: row.idSession,
        idClient: row.idClient,
        clientName: row.assignedRoutine.client.user.name ?? "Desconocido",
        idRoutine: row.idRoutine,
        routineName: row.assignedRoutine.routine.name,
        programs: row.assignedRoutine.routine.routineBelongProgram.map(
            (item) => ({
                id: item.trainingProgram.idProgram,
                name: item.trainingProgram.name,
            }),
        ),
        date: row.date,
        duration: row.duration,
        observations: row.observations,
        exercises: row.sessionExercises.map((item) => ({
            idExercise: item.idExercise,
            exerciseName: item.exercise.name,
            completed: item.completed,
            notes: item.notes,
        })),
        totalRoutineExercises: row.totalRoutineExercises,
        completionRate: Number(row.completionRate),
    };
}

function buildVisibilityWhere(
    scope: SessionAccessScope,
): Prisma.SessionWhereInput {
    switch (scope.kind) {
        case "all":
            return {};
        case "client":
            return { idClient: scope.idClient };
        case "programs":
            return {
                assignedRoutine: {
                    routine: {
                        routineBelongProgram: {
                            some: {
                                trainingProgram: accessiblePrograms(scope),
                            },
                        },
                    },
                },
            };
    }
}

function sessionOrderBy(
    filters: ISessionFilters,
): Prisma.SessionOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "desc";
    switch (filters.sortBy) {
        case "id":
            return [{ idSession: dir }];
        case "clientName":
            return [
                { assignedRoutine: { client: { user: { name: dir } } } },
                { idSession: "desc" },
            ];
        case "routineName":
            return [
                { assignedRoutine: { routine: { name: dir } } },
                { idSession: "desc" },
            ];
        case "durationMinutes":
            return [{ duration: dir }, { idSession: "desc" }];
        case "observations":
            return [{ observations: dir }, { idSession: "desc" }];
        case "executedExercisesCount":
            return [
                { sessionExercises: { _count: dir } },
                { idSession: "desc" },
            ];
        case "totalRoutineExercises":
            return [{ totalRoutineExercises: dir }, { idSession: "desc" }];
        case "completionRate":
            return [{ completionRate: dir }, { idSession: "desc" }];
        case "date":
        case undefined:
            return [{ date: dir }, { idSession: "desc" }];
        // completedExercisesCount se calcula en memoria.
        case "completedExercisesCount":
            return [{ date: "desc" }, { idSession: "desc" }];
    }
}

/** Implementación Prisma de persistencia y consulta de sesiones de entrenamiento. */
export class PrismaTrainingSessionDataSource
    implements ITrainingSessionDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findRoutineExerciseIds(
        idRoutine: number,
    ): Promise<readonly number[]> {
        const rows = await this.prisma.includesExercise.findMany({
            where: { idRoutine },
            select: { idExercise: true },
            orderBy: { idExercise: "asc" },
        });
        return rows.map((row) => row.idExercise);
    }

    async insert(
        data: INewTrainingSessionRecordData,
    ): Promise<ITrainingSessionRecord> {
        const row = await this.prisma.session.create({
            data: {
                idClient: data.idClient,
                idRoutine: data.idRoutine,
                date: data.date,
                duration: data.duration,
                observations: data.observations,
                totalRoutineExercises: data.totalRoutineExercises,
                completionRate: data.completionRate,
                sessionExercises: {
                    create: data.exercises.map((item) => ({
                        idExercise: item.idExercise,
                        completed: item.completed,
                        notes: item.notes,
                    })),
                },
            },
            select: sessionSelect,
        });
        return toRecord(row);
    }

    async findManyByScope(
        scope: SessionAccessScope,
        filters: ISessionFilters,
    ): Promise<ITrainingSessionRecordPage> {
        const conditions: Prisma.SessionWhereInput[] = [
            buildVisibilityWhere(scope),
        ];

        if (filters.clientId !== undefined) {
            conditions.push({ idClient: filters.clientId });
        }
        if (filters.routineId !== undefined) {
            conditions.push({ idRoutine: filters.routineId });
        }
        if (filters.programId !== undefined) {
            conditions.push({
                assignedRoutine: {
                    routine: {
                        routineBelongProgram: {
                            some: { idProgram: filters.programId },
                        },
                    },
                },
            });
        }
        if (filters.dateFrom !== undefined) {
            conditions.push({ date: { gte: filters.dateFrom } });
        }
        if (filters.dateTo !== undefined) {
            conditions.push({ date: { lte: filters.dateTo } });
        }

        const where: Prisma.SessionWhereInput = { AND: conditions };

        // completedExercisesCount no se puede ordenar en Prisma; se resuelve
        // sobre todo el conjunto filtrado y se pagina después.
        if (filters.sortBy === "completedExercisesCount") {
            const [total, rows] = await Promise.all([
                this.prisma.session.count({ where }),
                this.prisma.session.findMany({
                    where,
                    select: sessionSelect,
                    orderBy: [{ date: "desc" }, { idSession: "desc" }],
                }),
            ]);
            const direction = filters.sortOrder === "desc" ? -1 : 1;
            const records = rows.map(toRecord).sort((a, b) => {
                const aCount = a.exercises.filter((e) => e.completed).length;
                const bCount = b.exercises.filter((e) => e.completed).length;
                return (
                    (aCount - bCount) * direction ||
                    b.date.getTime() - a.date.getTime() ||
                    b.idSession - a.idSession
                );
            });
            return {
                items: records.slice(
                    (filters.page - 1) * filters.limit,
                    filters.page * filters.limit,
                ),
                total,
            };
        }

        const [total, rows] = await this.prisma.$transaction(async (tx) => {
            const count = await tx.session.count({ where });
            const items = await tx.session.findMany({
                where,
                select: sessionSelect,
                orderBy: sessionOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            });
            return [count, items] as const;
        });

        return {
            items: rows.map(toRecord),
            total,
        };
    }

    async findByIdWithAccess(
        actor: IUserActor,
        idSession: number,
    ): Promise<ITrainingSessionWithAccessRecord | null> {
        const row = await this.prisma.session.findUnique({
            where: { idSession },
            select: {
                ...sessionSelect,
                assignedRoutine: {
                    select: {
                        client: {
                            select: {
                                user: {
                                    select: {
                                        name: true,
                                    },
                                },
                            },
                        },
                        routine: {
                            select: {
                                name: true,
                                routineBelongProgram: {
                                    select: {
                                        trainingProgram: {
                                            select: {
                                                idProgram: true,
                                                name: true,
                                                generateRoutinePermission: {
                                                    where: {
                                                        idTrainer: actor.idUser,
                                                    },
                                                    select: {
                                                        idTrainer: true,
                                                    },
                                                },
                                                validateRoutinePermission: {
                                                    where: {
                                                        idTrainer: actor.idUser,
                                                    },
                                                    select: {
                                                        idTrainer: true,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                    orderBy: { idProgram: "asc" },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!row) return null;

        const programs = row.assignedRoutine.routine.routineBelongProgram;
        const hasGenerationPermission = programs.some(
            (item) => item.trainingProgram.generateRoutinePermission.length > 0,
        );
        const hasValidationPermission = programs.some(
            (item) => item.trainingProgram.validateRoutinePermission.length > 0,
        );

        return {
            record: toRecord(row),
            hasGenerationPermission,
            hasValidationPermission,
        };
    }
}
