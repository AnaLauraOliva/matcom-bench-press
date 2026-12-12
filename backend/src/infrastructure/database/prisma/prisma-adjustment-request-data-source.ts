import type { IAdjustmentRequestFilters } from "../../../application/gateways/adjustment-request-gateway.js";
import {
    INITIAL_ADJUSTMENT_REQUEST_STATE,
    OPEN_ADJUSTMENT_REQUEST_STATES,
    type AdjustmentRequestState,
} from "../../../domain/entities/adjustment-request.js";
import { INITIAL_ASSIGNMENT_STATE } from "../../../domain/entities/assignment-state.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type {
    IAdjustmentRequestDataSource,
    IAdjustmentRequestRecord,
    IAdjustmentRequestTargetRecord,
    IAdjustmentTrainerOptionRecord,
    ITrainerRoutineEligibilityRecord,
    UpdateAdjustmentRequestRecordOutcome,
} from "../../../interfaces/data-sources/adjustment-request-data-source.js";
import type { Prisma, PrismaClient } from "../generated/client.js";

const adjustmentRequestSelect = {
    idRequest: true,
    idClient: true,
    idTrainer: true,
    idRoutine: true,
    reason: true,
    result: true,
    state: true,
    date: true,
    resolvedAt: true,
    client: {
        select: {
            user: {
                select: {
                    name: true,
                },
            },
        },
    },
    trainer: {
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
        },
    },
} satisfies Prisma.AdjustmentRequestSelect;

type AdjustmentRequestRow = Prisma.AdjustmentRequestGetPayload<{
    select: typeof adjustmentRequestSelect;
}>;

function toRecord(row: AdjustmentRequestRow): IAdjustmentRequestRecord {
    return {
        idRequest: row.idRequest,
        idClient: row.idClient,
        clientName: row.client.user.name ?? "Desconocido",
        idTrainer: row.idTrainer,
        trainerName: row.trainer.user.name ?? "Desconocido",
        idRoutine: row.idRoutine,
        routineName: row.routine.name,
        reason: row.reason,
        result: row.result,
        state: row.state,
        date: row.date,
        resolvedAt: row.resolvedAt,
    };
}

function attendedProgramWhere(
    idTrainer: number,
): Prisma.TrainingProgramWhereInput {
    return {
        OR: [
            { generateRoutinePermission: { some: { idTrainer } } },
            { validateRoutinePermission: { some: { idTrainer } } },
        ],
    };
}

function clampResolvedDate(resolvedAt: Date, createdAt: Date): Date {
    return resolvedAt.getTime() < createdAt.getTime() ? createdAt : resolvedAt;
}

function buildVisibilityWhere(
    actor: IUserActor,
): Prisma.AdjustmentRequestWhereInput {
    switch (actor.role) {
        case "ADMIN":
            return {};
        case "CLIENT":
            return { idClient: actor.idUser };
        case "TRAINER":
            return { idTrainer: actor.idUser };
        case "HEAD_TRAINER":
            return {
                OR: [
                    { idTrainer: actor.idUser },
                    {
                        routine: {
                            routineBelongProgram: {
                                some: {
                                    trainingProgram: attendedProgramWhere(
                                        actor.idUser,
                                    ),
                                },
                            },
                        },
                    },
                ],
            };
    }
}

export class PrismaAdjustmentRequestDataSource
    implements IAdjustmentRequestDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findEligibleTrainersForRoutine(
        idRoutine: number,
    ): Promise<readonly IAdjustmentTrainerOptionRecord[]> {
        const rows = await this.prisma.trainer.findMany({
            where: {
                user: { active: true, name: { not: null } },
                OR: [
                    {
                        generateRoutinePermission: {
                            some: {
                                program: {
                                    routineBelongPrograms: {
                                        some: { idRoutine },
                                    },
                                },
                            },
                        },
                    },
                    {
                        AND: [
                            { headTrainer: { isNot: null } },
                            {
                                validateRoutinePermission: {
                                    some: {
                                        program: {
                                            routineBelongPrograms: {
                                                some: { idRoutine },
                                            },
                                        },
                                    },
                                },
                            },
                        ],
                    },
                ],
            },
            select: {
                idTrainer: true,
                specialty: true,
                user: { select: { name: true } },
                headTrainer: { select: { idHeadTrainer: true } },
            },
            orderBy: [{ user: { name: "asc" } }, { idTrainer: "asc" }],
        });

        return rows.map((row) => ({
            idTrainer: row.idTrainer,
            name: row.user.name ?? "Desconocido",
            specialty: row.specialty,
            isHeadTrainer: row.headTrainer !== null,
        }));
    }

    async findTrainerEligibilityForRoutine(
        idTrainer: number,
        idRoutine: number,
    ): Promise<ITrainerRoutineEligibilityRecord | null> {
        const row = await this.prisma.trainer.findFirst({
            where: { idTrainer, user: { name: { not: null } } },
            select: {
                user: { select: { active: true } },
                headTrainer: { select: { idHeadTrainer: true } },
                generateRoutinePermission: {
                    where: {
                        program: {
                            routineBelongPrograms: {
                                some: { idRoutine },
                            },
                        },
                    },
                    select: { idProgram: true },
                    take: 1,
                },
                validateRoutinePermission: {
                    where: {
                        program: {
                            routineBelongPrograms: {
                                some: { idRoutine },
                            },
                        },
                    },
                    select: { idProgram: true },
                    take: 1,
                },
            },
        });
        if (!row) return null;

        return {
            active: row.user.active,
            isHeadTrainer: row.headTrainer !== null,
            hasGenerationPermission: row.generateRoutinePermission.length > 0,
            hasValidationPermission: row.validateRoutinePermission.length > 0,
        };
    }

    async create(data: {
        readonly idClient: number;
        readonly idTrainer: number;
        readonly idRoutine: number;
        readonly reason: string | null;
        readonly date: Date;
    }): Promise<IAdjustmentRequestRecord | null> {
        return this.prisma.$transaction(async (tx) => {
            // Serializa peticiones simultáneas para el mismo cliente y rutina.
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${data.idClient}::int, ${data.idRoutine}::int)`;

            const existingOpen = await tx.adjustmentRequest.findFirst({
                where: {
                    idClient: data.idClient,
                    idRoutine: data.idRoutine,
                    state: { in: [...OPEN_ADJUSTMENT_REQUEST_STATES] },
                },
                select: { idRequest: true },
            });
            if (existingOpen !== null) return null;

            const created = await tx.adjustmentRequest.create({
                data: {
                    idClient: data.idClient,
                    idTrainer: data.idTrainer,
                    idRoutine: data.idRoutine,
                    reason: data.reason,
                    result: null,
                    state: INITIAL_ADJUSTMENT_REQUEST_STATE,
                    date: data.date,
                    resolvedAt: null,
                },
                select: adjustmentRequestSelect,
            });
            return toRecord(created);
        });
    }

    async findVisible(
        actor: IUserActor,
        filters: IAdjustmentRequestFilters,
    ): Promise<{
        readonly records: readonly IAdjustmentRequestRecord[];
        readonly total: number;
    }> {
        const and: Prisma.AdjustmentRequestWhereInput[] = [
            buildVisibilityWhere(actor),
        ];

        if (filters.state !== undefined) {
            and.push({ state: filters.state });
        }
        if (filters.routineId !== undefined) {
            and.push({ idRoutine: filters.routineId });
        }
        if (filters.clientId !== undefined) {
            and.push({ idClient: filters.clientId });
        }
        if (filters.trainerId !== undefined) {
            and.push({ idTrainer: filters.trainerId });
        }
        if (filters.dateFrom !== undefined) {
            and.push({ date: { gte: filters.dateFrom } });
        }
        if (filters.dateTo !== undefined) {
            and.push({ date: { lte: filters.dateTo } });
        }

        const where: Prisma.AdjustmentRequestWhereInput = { AND: and };
        const [total, rows] = await this.prisma.$transaction(async (tx) => {
            const count = await tx.adjustmentRequest.count({ where });
            const items = await tx.adjustmentRequest.findMany({
                where,
                select: adjustmentRequestSelect,
                orderBy: [{ date: "desc" }, { idRequest: "desc" }],
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            });
            return [count, items] as const;
        });

        return {
            records: rows.map(toRecord),
            total,
        };
    }

    async findByIdWithAccess(
        actor: IUserActor,
        idRequest: number,
    ): Promise<IAdjustmentRequestTargetRecord | null> {
        const row = await this.prisma.adjustmentRequest.findUnique({
            where: { idRequest },
            select: {
                ...adjustmentRequestSelect,
                client: {
                    select: {
                        user: {
                            select: {
                                name: true,
                                active: true,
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
                },
            },
        });
        if (!row) return null;

        const attendsRoutineProgram = row.routine.routineBelongProgram.some(
            (item) =>
                item.trainingProgram.generateRoutinePermission.length > 0 ||
                item.trainingProgram.validateRoutinePermission.length > 0,
        );

        return {
            record: {
                idRequest: row.idRequest,
                idClient: row.idClient,
                clientName: row.client.user.name ?? "Desconocido",
                idTrainer: row.idTrainer,
                trainerName: row.trainer.user.name ?? "Desconocido",
                idRoutine: row.idRoutine,
                routineName: row.routine.name,
                reason: row.reason,
                result: row.result,
                state: row.state,
                date: row.date,
                resolvedAt: row.resolvedAt,
            },
            attendsRoutineProgram,
            clientIsActive: row.client.user.active,
        };
    }

    async updateState(data: {
        readonly idRequest: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly state: AdjustmentRequestState;
        readonly result?: string | null;
        readonly resolvedAt?: Date | null;
    }): Promise<UpdateAdjustmentRequestRecordOutcome> {
        return this.prisma.$transaction(async (tx) => {
            const existing = await tx.adjustmentRequest.findUnique({
                where: { idRequest: data.idRequest },
                select: { idRequest: true, date: true },
            });
            if (!existing) return { outcome: "not-found" };

            const resolvedAt =
                data.resolvedAt instanceof Date
                    ? clampResolvedDate(data.resolvedAt, existing.date)
                    : data.resolvedAt;

            const updated = await tx.adjustmentRequest.updateMany({
                where: {
                    idRequest: data.idRequest,
                    state: { in: [...data.expectedStates] },
                },
                data: {
                    state: data.state,
                    ...(data.result !== undefined ? { result: data.result } : {}),
                    ...(resolvedAt !== undefined ? { resolvedAt } : {}),
                },
            });
            if (updated.count === 0) return { outcome: "invalid-state" };

            const row = await tx.adjustmentRequest.findUniqueOrThrow({
                where: { idRequest: data.idRequest },
                select: adjustmentRequestSelect,
            });
            return { outcome: "updated", record: toRecord(row) };
        });
    }

    async applyAdjustment(data: {
        readonly idRequest: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly idClient: number;
        readonly idOldRoutine: number;
        readonly idNewRoutine: number;
        readonly result: string;
        readonly resolvedAt: Date;
    }): Promise<UpdateAdjustmentRequestRecordOutcome> {
        return this.prisma.$transaction(async (tx) => {
            const existing = await tx.adjustmentRequest.findUnique({
                where: { idRequest: data.idRequest },
                select: { idRequest: true, date: true },
            });
            if (!existing) return { outcome: "not-found" };

            const resolvedAt = clampResolvedDate(data.resolvedAt, existing.date);

            const updated = await tx.adjustmentRequest.updateMany({
                where: {
                    idRequest: data.idRequest,
                    state: { in: [...data.expectedStates] },
                },
                data: {
                    state: "Aplicado",
                    result: data.result,
                    resolvedAt,
                },
            });
            if (updated.count === 0) return { outcome: "invalid-state" };

            await tx.isModification.upsert({
                where: {
                    originalRoutineId_modificatedRoutineId: {
                        originalRoutineId: data.idOldRoutine,
                        modificatedRoutineId: data.idNewRoutine,
                    },
                },
                create: {
                    originalRoutineId: data.idOldRoutine,
                    modificatedRoutineId: data.idNewRoutine,
                },
                update: {},
            });

            await tx.assignedRoutine.updateMany({
                where: {
                    idClient: data.idClient,
                    idRoutine: data.idOldRoutine,
                    state: "Activo",
                },
                data: { state: "Inactivo" },
            });

            await tx.assignedRoutine.upsert({
                where: {
                    idClient_idRoutine: {
                        idClient: data.idClient,
                        idRoutine: data.idNewRoutine,
                    },
                },
                create: {
                    idClient: data.idClient,
                    idRoutine: data.idNewRoutine,
                    state: INITIAL_ASSIGNMENT_STATE,
                },
                update: {
                    state: INITIAL_ASSIGNMENT_STATE,
                },
            });

            const row = await tx.adjustmentRequest.findUniqueOrThrow({
                where: { idRequest: data.idRequest },
                select: adjustmentRequestSelect,
            });
            return { outcome: "updated", record: toRecord(row) };
        });
    }
}
