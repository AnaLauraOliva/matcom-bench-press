import { IRoutineValidation } from "../../../domain/entities/routine-summary.js";
import { IUserActor } from "../../../domain/entities/user-actor.js";
import { RoutineAccessScope } from "../../../domain/policies/routine-access-policy.js";
import {
    IListRoutinesRecordPage,
    IRoutineBaseRecord,
    IRoutineDataSource,
    IRoutineWithAccessRecord,
} from "../../../interfaces/data-sources/routine-data-source.js";
import type { Prisma, PrismaClient } from "../generated/client.js";
type RoutineBaseRow = Prisma.RoutineGetPayload<{
    select: ReturnType<typeof routineListSelect>;
}>;
function routineWhere(scope: RoutineAccessScope): Prisma.RoutineWhereInput {
    switch (scope.kind) {
        case "all":
            return {};
        case "assigned":
            return {
                assignedRoutines: {
                    some: { idClient: scope.idClient },
                },
            };
        case "generation":
            return {
                routineBelongProgram: {
                    some: {
                        trainingProgram: {
                            generateRoutinePermission: {
                                some: { idTrainer: scope.idTrainer },
                            },
                        },
                    },
                },
            };
        case "any":
            return {
                OR: [
                    {
                        routineBelongProgram: {
                            some: {
                                trainingProgram: {
                                    generateRoutinePermission: {
                                        some: { idTrainer: scope.idTrainer },
                                    },
                                },
                            },
                        },
                    },
                    {
                        routineBelongProgram: {
                            some: {
                                trainingProgram: {
                                    validateRoutinePermission: {
                                        some: { idHeadTrainer: scope.idTrainer },
                                    },
                                },
                            },
                        },
                    },
                ],
            };
    }
}
function toValidationRecord(
    record: RoutineBaseRow["validateRoutine"],
): IRoutineValidation {
    if (record === null) {
        return {
            status: "Pendiente",
            date: null,
            validatorId: null,
            validatorName: null,
            observations: null,
        };
    }
    return {
        status: record.approved ? "Aprobada" : "Rechazada",
        date: record.date,
        validatorId: record.idValdidator,
        validatorName: record.validator.trainer.user.name ?? "Desconocido",
        observations: record.observations,
    };
}
function toBaseRecord(row: RoutineBaseRow): IRoutineBaseRecord {
    return {
        idRoutine: row.idRoutine,
        name: row.name,
        date: row.date,
        idCreator: row.idCreator,
        creatorName: row.creator.user.name ?? "Desconocido",
        creatorSpecialty: row.creator.specialty,
        validation: toValidationRecord(row.validateRoutine),
        parameters: {
            strength: Number(row.strength),
            cardio: Number(row.cardio),
            flexibility: Number(row.flexibility),
            exercisesNumber: row.exercisesNumber,
        },
        programNames: row.routineBelongProgram.map(
            (p) => p.trainingProgram.name,
        ),
        assignedClientsCount: row._count.assignedRoutines,
    };
}

const routineListSelect = () =>
    ({
        idRoutine: true,
        name: true,
        date: true,
        strength: true,
        flexibility: true,
        cardio: true,
        exercisesNumber: true,
        idCreator: true,

        creator: {
            select: {
                specialty: true,
                user: { select: { name: true } },
            },
        },
        routineBelongProgram: {
            select: {
                trainingProgram: {
                    select: { name: true },
                },
            },
        },
        validateRoutine: {
            select: {
                idValdidator: true,
                date: true,
                approved: true,
                observations: true,
                validator: {
                    select: {
                        trainer: {
                            select: { user: { select: { name: true } } },
                        },
                    },
                },
            },
        },

        _count: {
            select: {
                assignedRoutines: true,
            },
        },
    }) satisfies Prisma.RoutineSelect;
const routineBaseSelect = (actorId: number) =>
    ({
        idRoutine: true,
        name: true,
        date: true,
        strength: true,
        flexibility: true,
        cardio: true,
        exercisesNumber: true,
        idCreator: true,

        creator: {
            select: {
                specialty: true,
                user: { select: { name: true } },
            },
        },
        routineBelongProgram: {
            select: {
                trainingProgram: {
                    select: {
                        name: true,
                        generateRoutinePermission: {
                            where: { idTrainer: actorId },
                            select: { idTrainer: true },
                        },
                        validateRoutinePermission: {
                            where: { idHeadTrainer: actorId },
                            select: { idHeadTrainer: true },
                        },
                    },
                },
            },
        },
        validateRoutine: {
            select: {
                idValdidator: true,
                date: true,
                approved: true,
                observations: true,
                validator: {
                    select: {
                        trainer: {
                            select: { user: { select: { name: true } } },
                        },
                    },
                },
            },
        },
        assignedRoutines: {
            where: { idClient: actorId },
            select: { idClient: true },
        },
        _count: { select: { assignedRoutines: true } },
    }) satisfies Prisma.RoutineSelect;

export class PrismaRoutineDataSource implements IRoutineDataSource {
    constructor(private readonly prisma: PrismaClient) {}
    async findByIdWithAccess(
        idRoutine: number,
        actor: IUserActor,
    ): Promise<IRoutineWithAccessRecord | null> {
        const row = await this.prisma.routine.findUnique({
            where: { idRoutine },
            select: routineBaseSelect(actor.idUser),
        });
        if (row === null) return null;
        return {
            ...toBaseRecord(row),
            isAssigned: row.assignedRoutines.length > 0,
            hasGenerationPermission: row.routineBelongProgram.some(
                (p) => p.trainingProgram.generateRoutinePermission.length > 0,
            ),
            hasValidationPermission: row.routineBelongProgram.some(
                (p) => p.trainingProgram.validateRoutinePermission.length > 0,
            ),
        };
    }
    async findManyByScope(
        scope: RoutineAccessScope,
    ): Promise<IListRoutinesRecordPage> {
        const rows = await this.prisma.routine.findMany({
            where: routineWhere(scope),
            select: routineListSelect(),
            orderBy: [{ date: "desc" }, { idRoutine: "desc" }],
        });
        return {
            routines: rows.map((row)=> (toBaseRecord(row)))
        }
    }
}
