import {
    INewRoutineData,
    IPendingRoutineSort,
    IRoutineFilters,
    IRoutineValidationHistoryFilters,
    IUpdateRoutineData,
    RoutineSortField,
} from "../../../../application/gateways/routines/routine-gateway.js";
import {
    type AssignmentState,
    isAssignmentState,
} from "../../../../domain/entities/assignments/assignment-state.js";
import { IProgramGenerationTarget } from "../../../../domain/entities/routines/routine-generation.js";
import { IRoutineValidation } from "../../../../domain/entities/routines/routine-summary.js";
import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { RoutineAccessScope } from "../../../../domain/policies/routines/routine-access-policy.js";
import {
    IListPendingRoutinesRecordPage,
    IListRoutinesPagination,
    IListRoutinesRecordPage,
    IPendingRoutineRecord,
    IRegisterRoutineValidationRecordResult,
    IRoutineBaseRecord,
    IRoutineDataSource,
    IRoutineEditRecord,
    IRoutineValidationHistoryRecord,
    IRoutineValidationHistoryRecordPage,
    IRoutineWithAccessRecord,
} from "../../../../interfaces/data-sources/routines/routine-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
type RoutineBaseRow = Prisma.RoutineGetPayload<{
    select: ReturnType<typeof routineListSelect>;
}>;

function prismaErrorCode(error: unknown): string | undefined {
    if (typeof error !== "object" || error === null || !("code" in error)) {
        return undefined;
    }
    const code = (error as { readonly code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
}

function validationHistoryWhere(
    idRoutine: number,
    filters: IRoutineValidationHistoryFilters,
): Prisma.RoutineValidationHistoryWhereInput {
    const where: Prisma.RoutineValidationHistoryWhereInput = { idRoutine };
    if (filters.state !== undefined) where.state = filters.state;
    if (filters.actorId !== undefined) where.idActor = filters.actorId;
    if (filters.search !== undefined && filters.search.length > 0) {
        where.OR = [
            {
                actor: {
                    name: { contains: filters.search, mode: "insensitive" },
                },
            },
            {
                observations: {
                    contains: filters.search,
                    mode: "insensitive",
                },
            },
        ];
    }
    if (filters.dateFrom !== undefined || filters.dateTo !== undefined) {
        where.date = {
            ...(filters.dateFrom !== undefined
                ? { gte: filters.dateFrom }
                : {}),
            ...(filters.dateTo !== undefined ? { lte: filters.dateTo } : {}),
        };
    }
    return where;
}

// idValidation mantiene el orden real de los eventos aunque dos validaciones
// compartan la misma fecha (la columna es tipo date).
function validationHistoryOrderBy(
    filters: IRoutineValidationHistoryFilters,
): Prisma.RoutineValidationHistoryOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "desc";
    switch (filters.sortBy) {
        case "date":
            return [{ date: dir }, { idValidation: "desc" }];
        case "state":
            return [{ state: dir }, { idValidation: "desc" }];
        case "actorName":
            return [{ actor: { name: dir } }, { idValidation: "desc" }];
        case "id":
        case undefined:
        default:
            return [{ idValidation: dir }];
    }
}

// Este es el where de consultar por rutinas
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
                                        some: {
                                            idTrainer: scope.idTrainer,
                                        },
                                    },
                                },
                            },
                        },
                    },
                ],
            };
    }
}

// Este es el where de consultar rutinas dentro de un programa de entrenamiento
function routineProgramWhere(
    programId: number,
    filters: IRoutineFilters,
): Prisma.RoutineWhereInput {
    const conditions: Prisma.RoutineWhereInput[] = [
        { routineBelongProgram: { some: { idProgram: programId } } },
    ];

    if (filters.search !== undefined) {
        conditions.push({
            name: { contains: filters.search, mode: "insensitive" },
        });
    }
    if (filters.creatorId !== undefined) {
        conditions.push({ idCreator: filters.creatorId });
    }
    if (filters.creatorName !== undefined) {
        conditions.push({
            creator: {
                user: {
                    name: {
                        contains: filters.creatorName,
                        mode: "insensitive",
                    },
                },
            },
        });
    }
    switch (filters.validationStatus) {
        case "Pendiente":
            conditions.push({ validateRoutine: null });
            break;
        case "Aprobada":
            conditions.push({
                validateRoutine: { is: { approved: true } },
            });
            break;
        case "Rechazada":
            conditions.push({
                validateRoutine: { is: { approved: false } },
            });
            break;
    }
    if (filters.validatorId != undefined) {
        conditions.push({
            validateRoutine: {
                is: { idValdidator: filters.validatorId },
            },
        });
    }
    if (filters.validationDateFrom !== undefined) {
        conditions.push({
            validateRoutine: {
                is: { date: { gte: filters.validationDateFrom } },
            },
        });
    }
    if (filters.validationDateTo !== undefined) {
        conditions.push({
            validateRoutine: {
                is: { date: { lte: filters.validationDateTo } },
            },
        });
    }

    if (filters.dateFrom !== undefined) {
        conditions.push({ date: { gte: filters.dateFrom } });
    }
    if (filters.dateTo !== undefined) {
        conditions.push({ date: { lte: filters.dateTo } });
    }

    if (filters.minStrength !== undefined) {
        conditions.push({ strength: { gte: filters.minStrength } });
    }
    if (filters.maxStrength !== undefined) {
        conditions.push({ strength: { lte: filters.maxStrength } });
    }
    if (filters.minCardio !== undefined) {
        conditions.push({ cardio: { gte: filters.minCardio } });
    }
    if (filters.maxCardio !== undefined) {
        conditions.push({ cardio: { lte: filters.maxCardio } });
    }
    if (filters.minFlexibility !== undefined) {
        conditions.push({ flexibility: { gte: filters.minFlexibility } });
    }
    if (filters.maxFlexibility !== undefined) {
        conditions.push({ flexibility: { lte: filters.maxFlexibility } });
    }
    if (filters.minExercisesNumber !== undefined) {
        conditions.push({
            exercisesNumber: { gte: filters.minExercisesNumber },
        });
    }
    if (filters.maxExercisesNumber !== undefined) {
        conditions.push({
            exercisesNumber: { lte: filters.maxExercisesNumber },
        });
    }

    if (filters.assignedClientId !== undefined) {
        conditions.push({
            assignedRoutines: {
                some: { idClient: filters.assignedClientId },
            },
        });
    }

    // Vista del cliente sobre las rutinas del programa.
    if (
        filters.assignment !== undefined &&
        filters.assignmentClientId !== undefined
    ) {
        if (filters.assignment === "assigned") {
            conditions.push({
                assignedRoutines: {
                    some: { idClient: filters.assignmentClientId },
                },
            });
        } else if (filters.assignment === "not_assigned") {
            conditions.push({
                assignedRoutines: {
                    none: { idClient: filters.assignmentClientId },
                },
            });
        }
    }

    return { AND: conditions };
}

function routineOrderBy(filters: {
    readonly sortBy?: RoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}): Prisma.RoutineOrderByWithRelationInput[] {
    const sortOrder = filters.sortOrder ?? "desc";
    switch (filters.sortBy) {
        case "id":
            return [{ idRoutine: sortOrder }];
        case "name":
            return [{ name: sortOrder }, { idRoutine: "desc" }];
        case "strength":
            return [{ strength: sortOrder }, { idRoutine: "desc" }];
        case "cardio":
            return [{ cardio: sortOrder }, { idRoutine: "desc" }];
        case "flexibility":
            return [{ flexibility: sortOrder }, { idRoutine: "desc" }];
        case "exercisesNumber":
            return [{ exercisesNumber: sortOrder }, { idRoutine: "desc" }];
        case "validationDate":
            return [
                { validateRoutine: { date: sortOrder } },
                { idRoutine: "desc" },
            ];
        case "validationStatus":
            return [
                { validateRoutine: { approved: sortOrder } },
                { idRoutine: "desc" },
            ];
        case "validatorName":
            return [
                {
                    validateRoutine: {
                        validator: { trainer: { user: { name: sortOrder } } },
                    },
                },
                { idRoutine: "desc" },
            ];
        case "validationObservations":
            return [
                { validateRoutine: { observations: sortOrder } },
                { idRoutine: "desc" },
            ];
        case "creatorName":
            return [
                { creator: { user: { name: sortOrder } } },
                { idRoutine: "desc" },
            ];
        case "creatorSpecialty":
            return [
                { creator: { specialty: sortOrder } },
                { idRoutine: "desc" },
            ];
        case "assignedClientsCount":
            return [
                { assignedRoutines: { _count: sortOrder } },
                { idRoutine: "desc" },
            ];
        case "automaticGeneration":
            return [{ automaticGeneration: sortOrder }, { idRoutine: "desc" }];
        case "is_deleted":
            return [{ isDeleted: sortOrder }, { idRoutine: "desc" }];
        // assignmentState y active dependen del cliente que consulta; se
        // resuelven en memoria y sin estado se conserva el orden por fecha.
        case "assignmentState":
        case "active":
        case "date":
        case undefined:
            return [{ date: sortOrder }, { idRoutine: "desc" }];
    }
}
function pendingRoutineOrderBy(
    order?: IPendingRoutineSort,
): Prisma.RoutineOrderByWithRelationInput[] {
    const sortOrder = order?.sortOrder ?? "desc";
    switch (order?.sortBy) {
        case "id":
            return [{ idRoutine: sortOrder }];
        case "name":
            return [{ name: sortOrder }, { idRoutine: "desc" }];
        case "creatorName":
            return [
                { creator: { user: { name: sortOrder } } },
                { idRoutine: "desc" },
            ];
        case "date":
        case undefined:
            return [{ date: sortOrder }, { idRoutine: "desc" }];
        // programName se desempata en memoria (es una relación a varios).
        case "programName":
            return [{ date: "desc" }, { idRoutine: "desc" }];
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
function toBaseRecord(
    row: RoutineBaseRow,
    assignmentState?: AssignmentState,
): IRoutineBaseRecord {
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
        automaticGeneration: row.automaticGeneration,
        isDeleted: row.isDeleted,
        ...(assignmentState !== undefined ? { assignmentState } : {}),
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
        automaticGeneration: true,
        isDeleted: true,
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

// Para editar una rutina se leen también los ids de sus programas y ejercicios,
// necesarios para comprobar permisos y restaurar el estado si algo falla.
const routineEditSelect = () =>
    ({
        ...routineListSelect(),
        routineBelongProgram: {
            select: {
                idProgram: true,
                trainingProgram: { select: { name: true } },
            },
            orderBy: { idProgram: "asc" },
        },
        includesExercises: {
            select: { idExercise: true },
            orderBy: { idExercise: "asc" },
        },
    }) satisfies Prisma.RoutineSelect;

type RoutineEditRow = Prisma.RoutineGetPayload<{
    select: ReturnType<typeof routineEditSelect>;
}>;

function toEditRecord(row: RoutineEditRow): IRoutineEditRecord {
    return {
        ...toBaseRecord(row),
        programIds: row.routineBelongProgram.map((p) => p.idProgram),
        exerciseIds: row.includesExercises.map((e) => e.idExercise),
    };
}

const routineBaseSelect = (actorId: number) =>
    ({
        idRoutine: true,
        name: true,
        date: true,
        strength: true,
        flexibility: true,
        cardio: true,
        exercisesNumber: true,
        automaticGeneration: true,
        isDeleted: true,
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
                            where: { idTrainer: actorId },
                            select: { idTrainer: true },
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
            select: { idClient: true, state: true },
        },
        _count: { select: { assignedRoutines: true } },
    }) satisfies Prisma.RoutineSelect;

// Las rutinas pendientes son las que todavía no tienen fila en Validar_Rutina.
// Solo se consideran las que pertenecen a programas en los que el jefe de sala
// (que también es entrenador) tiene permiso de validar en TODOS ellos.
function pendingRoutineWhere(idTrainer: number): Prisma.RoutineWhereInput {
    return {
        validateRoutine: null,
        routineBelongProgram: {
            some: {},
            every: {
                trainingProgram: {
                    validateRoutinePermission: {
                        some: { idTrainer },
                    },
                },
            },
        },
    };
}

const pendingRoutineSelect = (idTrainer: number) =>
    ({
        idRoutine: true,
        name: true,
        date: true,
        idCreator: true,
        creator: {
            select: {
                user: { select: { name: true } },
            },
        },
        routineBelongProgram: {
            where: {
                trainingProgram: {
                    validateRoutinePermission: {
                        some: { idTrainer },
                    },
                },
            },
            select: {
                trainingProgram: {
                    select: { idProgram: true, name: true },
                },
            },
            orderBy: { idProgram: "asc" },
            take: 1,
        },
    }) satisfies Prisma.RoutineSelect;

type PendingRoutineRow = Prisma.RoutineGetPayload<{
    select: ReturnType<typeof pendingRoutineSelect>;
}>;

function toPendingRoutineRecord(
    row: PendingRoutineRow,
): IPendingRoutineRecord | null {
    const program = row.routineBelongProgram[0]?.trainingProgram;
    if (program === undefined) return null;
    return {
        idRoutine: row.idRoutine,
        name: row.name,
        date: row.date,
        idCreator: row.idCreator,
        creatorName: row.creator.user.name ?? "Desconocido",
        idProgram: program.idProgram,
        programName: program.name,
    };
}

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
        const rawAssignmentState = row.assignedRoutines[0]?.state;
        return {
            ...toBaseRecord(
                row,
                rawAssignmentState !== undefined &&
                    isAssignmentState(rawAssignmentState)
                    ? rawAssignmentState
                    : undefined,
            ),
            isAssigned: row.assignedRoutines.length > 0,
            hasGenerationPermission: row.routineBelongProgram.some(
                (p) => p.trainingProgram.generateRoutinePermission.length > 0,
            ),
            hasValidationPermission: row.routineBelongProgram.some(
                (p) => p.trainingProgram.validateRoutinePermission.length > 0,
            ),
            // La validación (aceptar/rechazar/listar pendientes) exige permiso
            // en TODOS los programas de la rutina.
            hasValidationPermissionInAllPrograms:
                row.routineBelongProgram.length > 0 &&
                row.routineBelongProgram.every(
                    (p) =>
                        p.trainingProgram.validateRoutinePermission.length > 0,
                ),
        };
    }
    async findManyByScope(
        scope: RoutineAccessScope,
        pagination: IListRoutinesPagination,
    ): Promise<IListRoutinesRecordPage> {
        const { page, limit } = pagination;
        const where = routineWhere(scope);

        // `assignmentState`/`active` solo existen para el cliente asignado y
        // se calculan tras leer las asignaciones; se ordena el conjunto
        // completo filtrado y se pagina en memoria.
        if (
            scope.kind === "assigned" &&
            (pagination.sortBy === "assignmentState" ||
                pagination.sortBy === "active")
        ) {
            const rows = await this.prisma.routine.findMany({
                where,
                select: routineListSelect(),
                orderBy: [{ date: "desc" }, { idRoutine: "desc" }],
            });
            const assignmentStates = await this.findAssignmentStates(
                scope.idClient,
                rows.map((row) => row.idRoutine),
            );
            const records = rows.map((row) =>
                toBaseRecord(row, assignmentStates.get(row.idRoutine)),
            );
            const direction = pagination.sortOrder === "desc" ? -1 : 1;
            const sortValue = (
                record: IRoutineBaseRecord,
            ): string | boolean | null =>
                pagination.sortBy === "active"
                    ? record.assignmentState === "Activo"
                    : (record.assignmentState ?? null);
            records.sort((a, b) => {
                const aValue = sortValue(a);
                const bValue = sortValue(b);
                // Los valores nulos se mantienen al final en ambos sentidos.
                if (aValue === null && bValue !== null) return 1;
                if (bValue === null && aValue !== null) return -1;
                const comparison =
                    typeof aValue === "boolean" &&
                    typeof bValue === "boolean"
                        ? Number(aValue) - Number(bValue)
                        : String(aValue).localeCompare(String(bValue), "es", {
                              sensitivity: "base",
                          });
                return (
                    comparison * direction ||
                    b.date.getTime() - a.date.getTime() ||
                    b.idRoutine - a.idRoutine
                );
            });
            return {
                routines: records.slice((page - 1) * limit, page * limit),
                total: records.length,
            };
        }

        const [rows, total] = await Promise.all([
            this.prisma.routine.findMany({
                where,
                select: routineListSelect(),
                orderBy: routineOrderBy(pagination),
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.routine.count({ where }),
        ]);
        // Cuando consulta un cliente se añade el estado de cada asignación
        // para que sepa cuál de sus rutinas está activa, inactiva o completada.
        const assignmentStates =
            scope.kind === "assigned"
                ? await this.findAssignmentStates(
                      scope.idClient,
                      rows.map((row) => row.idRoutine),
                  )
                : undefined;
        return {
            routines: rows.map((row) =>
                toBaseRecord(row, assignmentStates?.get(row.idRoutine)),
            ),
            total,
        };
    }

    // Estado de las asignaciones cliente-rutina para las rutinas indicadas.
    private async findAssignmentStates(
        clientId: number,
        routineIds: readonly number[],
    ): Promise<Map<number, AssignmentState>> {
        if (routineIds.length === 0) return new Map();
        const rows = await this.prisma.assignedRoutine.findMany({
            where: { idClient: clientId, idRoutine: { in: [...routineIds] } },
            select: { idRoutine: true, state: true },
        });
        const states = new Map<number, AssignmentState>();
        for (const row of rows) {
            if (isAssignmentState(row.state)) {
                states.set(row.idRoutine, row.state);
            }
        }
        return states;
    }

    async findManyByProgram(
        programId: number,
        filters: IRoutineFilters,
        { page, limit }: IListRoutinesPagination,
    ): Promise<IListRoutinesRecordPage> {
        const where = routineProgramWhere(programId, filters);
        // Se hacen dos consultas, una por los valores no nulos que se ordenan
        // por fecha y una para los nulos. La paginación se reparte entre ambos
        // grupos para respetar el orden concatenado.
        if (filters.sortBy === "validationDate") {
            const sortOrder = filters.sortOrder ?? "desc";
            const validatedWhere: Prisma.RoutineWhereInput = {
                AND: [where, { validateRoutine: { isNot: null } }],
            };
            const pendingWhere: Prisma.RoutineWhereInput = {
                AND: [where, { validateRoutine: null }],
            };
            const [validatedTotal, pendingTotal] = await Promise.all([
                this.prisma.routine.count({ where: validatedWhere }),
                this.prisma.routine.count({ where: pendingWhere }),
            ]);

            const offset = (page - 1) * limit;
            const validatedTake = Math.max(
                0,
                Math.min(limit, validatedTotal - offset),
            );
            const pendingSkip = Math.max(0, offset - validatedTotal);
            const pendingTake = limit - validatedTake;

            const validatedPromise: Promise<RoutineBaseRow[]> =
                validatedTake === 0
                    ? Promise.resolve([])
                    : this.prisma.routine.findMany({
                          where: validatedWhere,
                          select: routineListSelect(),
                          orderBy: [
                              { validateRoutine: { date: sortOrder } },
                              { idRoutine: "desc" },
                          ],
                          skip: Math.min(offset, validatedTotal),
                          take: validatedTake,
                      });
            const pendingPromise: Promise<RoutineBaseRow[]> =
                pendingTake === 0
                    ? Promise.resolve([])
                    : this.prisma.routine.findMany({
                          where: pendingWhere,
                          select: routineListSelect(),
                          orderBy: [{ idRoutine: "desc" }],
                          skip: pendingSkip,
                          take: pendingTake,
                      });

            const [validated, pending] = await Promise.all([
                validatedPromise,
                pendingPromise,
            ]);
            return {
                routines: [...validated, ...pending].map((row) =>
                    toBaseRecord(row),
                ),
                total: validatedTotal + pendingTotal,
            };
        }

        const [rows, total] = await Promise.all([
            this.prisma.routine.findMany({
                where,
                select: routineListSelect(),
                orderBy: routineOrderBy(filters),
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.routine.count({ where }),
        ]);
        return {
            routines: rows.map((row) => toBaseRecord(row)),
            total,
        };
    }
    async findPendingByValidationPermission(
        idTrainer: number,
        { page, limit }: IListRoutinesPagination,
        order?: IPendingRoutineSort,
    ): Promise<IListPendingRoutinesRecordPage> {
        const where = pendingRoutineWhere(idTrainer);

        // El nombre del programa vive en una relación a varios; para ordenar
        // por él se trae todo el conjunto filtrado y se pagina en memoria.
        if (order?.sortBy === "programName") {
            const rows = await this.prisma.routine.findMany({
                where,
                select: pendingRoutineSelect(idTrainer),
                orderBy: [{ date: "desc" }, { idRoutine: "desc" }],
            });
            const direction = order.sortOrder === "desc" ? -1 : 1;
            const records = rows
                .map(toPendingRoutineRecord)
                .filter(
                    (record): record is IPendingRoutineRecord =>
                        record !== null,
                )
                .sort(
                    (a, b) =>
                        a.programName.localeCompare(b.programName, "es", {
                            sensitivity: "base",
                        }) * direction ||
                        b.date.getTime() - a.date.getTime() ||
                        b.idRoutine - a.idRoutine,
                );
            return {
                routines: records.slice((page - 1) * limit, page * limit),
                total: records.length,
            };
        }

        const [rows, total] = await Promise.all([
            this.prisma.routine.findMany({
                where,
                select: pendingRoutineSelect(idTrainer),
                orderBy: pendingRoutineOrderBy(order),
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.routine.count({ where }),
        ]);
        return {
            routines: rows
                .map(toPendingRoutineRecord)
                .filter(
                    (record): record is IPendingRoutineRecord =>
                        record !== null,
                ),
            total,
        };
    }
    async registerRoutineValidation(
        idRoutine: number,
        idTrainer: number,
        approved: boolean,
        observations: string,
    ): Promise<IRegisterRoutineValidationRecordResult> {
        try {
            const row = await this.prisma.$transaction(async (tx) => {
                const created = await tx.validateRoutine.create({
                    data: {
                        idValdidator: idTrainer,
                        idRoutine,
                        approved,
                        observations,
                    },
                    select: {
                        date: true,
                        approved: true,
                        observations: true,
                        routine: { select: { name: true } },
                        validator: {
                            select: {
                                idHeadTrainer: true,
                                trainer: {
                                    select: {
                                        user: { select: { name: true } },
                                    },
                                },
                            },
                        },
                    },
                });
                // El historial registra el mismo evento con su actor. Ambas
                // escrituras ocurren en la misma transacción.
                await tx.routineValidationHistory.create({
                    data: {
                        idRoutine,
                        state: approved ? "Aprobada" : "Rechazada",
                        idActor: idTrainer,
                        observations,
                        date: created.date,
                    },
                });
                return created;
            });
            return {
                outcome: "validated",
                routine: {
                    idRoutine,
                    name: row.routine.name,
                    validationDate: row.date,
                    idValidator: row.validator.idHeadTrainer,
                    validatorName:
                        row.validator.trainer.user.name ?? "Desconocido",
                    approved: row.approved,
                    observations: row.observations,
                },
            };
        } catch (error) {
            switch (prismaErrorCode(error)) {
                // En general P2002 es violación de clave unitaria. Como el id de rutina tiene que ser
                // único quien sea que intente agregar una aceptación y la rutina ya esté en la tabla
                // va a lanzar este error.
                case "P2002":
                    return { outcome: "already_validated", routine: null };
                case "P2003":
                    return { outcome: "not_found", routine: null };
                default:
                    throw error;
            }
        }
    }

    async findValidationHistory(
        idRoutine: number,
        filters: IRoutineValidationHistoryFilters,
    ): Promise<IRoutineValidationHistoryRecordPage> {
        const where = validationHistoryWhere(idRoutine, filters);
        const [rows, total] = await this.prisma.$transaction([
            this.prisma.routineValidationHistory.findMany({
                where,
                orderBy: validationHistoryOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
                select: {
                    idValidation: true,
                    idRoutine: true,
                    state: true,
                    date: true,
                    idActor: true,
                    observations: true,
                    actor: { select: { name: true } },
                },
            }),
            this.prisma.routineValidationHistory.count({ where }),
        ]);
        return {
            entries: rows.map((row) => ({
                idValidation: row.idValidation,
                idRoutine: row.idRoutine,
                state: row.state,
                date: row.date,
                idActor: row.idActor,
                actorName: row.actor.name ?? "Desconocido",
                observations: row.observations,
            })),
            total,
        };
    }

    async hasValidationAction(
        idRoutine: number,
        actorId: number,
    ): Promise<boolean> {
        const row = await this.prisma.routineValidationHistory.findFirst({
            where: {
                idRoutine,
                idActor: actorId,
                state: { not: "Pendiente" },
            },
            select: { idValidation: true },
        });
        return row !== null;
    }

    async markModifiedRoutineAsPending(
        idRoutine: number,
        idActor: number,
    ): Promise<void> {
        await this.prisma.$transaction(async (tx) => {
            const validation = await tx.validateRoutine.findUnique({
                where: { idRoutine },
                select: { approved: true },
            });
            // Una rutina pendiente ya está en el estado correcto y una aprobada
            // no puede modificarse. Solo se reinicia la rechazada.
            if (validation === null || validation.approved) return;

            await tx.validateRoutine.delete({ where: { idRoutine } });
            await tx.routineValidationHistory.create({
                data: {
                    idRoutine,
                    state: "Pendiente",
                    idActor,
                    observations: "",
                },
            });
        });
    }

    async findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]> {
        const ids = [...new Set(programIds)];
        if (ids.length === 0) return [];
        const rows = await this.prisma.trainingProgram.findMany({
            where: { idProgram: { in: ids } },
            select: {
                idProgram: true,
                name: true,
                active: true,
                generateRoutinePermission: {
                    where: { idTrainer: trainerId },
                    select: { idTrainer: true },
                },
                programCoversGroups: {
                    select: { idGroup: true },
                },
            },
        });
        return rows.map((row) => ({
            id: row.idProgram,
            name: row.name,
            active: row.active,
            hasGenerationPermission: row.generateRoutinePermission.length > 0,
            muscleGroupIds: row.programCoversGroups.map((g) => g.idGroup),
        }));
    }

    async findByIdForEdit(idRoutine: number): Promise<IRoutineEditRecord | null> {
        const row = await this.prisma.routine.findUnique({
            where: { idRoutine },
            select: routineEditSelect(),
        });
        return row === null ? null : toEditRecord(row);
    }

    async create(
        data: INewRoutineData,
        automatic: boolean,
    ): Promise<IRoutineBaseRecord> {
        const row = await this.prisma.$transaction(async (tx) => {
            const created = await tx.routine.create({
                data: {
                    name: data.name,
                    idCreator: data.creatorId,
                    strength: data.parameters.strength,
                    cardio: data.parameters.cardio,
                    flexibility: data.parameters.flexibility,
                    exercisesNumber: data.parameters.exercisesNumber,
                    automaticGeneration: automatic,
                    routineBelongProgram: {
                        create: data.programIds.map((idProgram) => ({
                            idProgram,
                        })),
                    },
                    includesExercises: {
                        create: data.exerciseIds.map((idExercise) => ({
                            idExercise,
                        })),
                    },
                },
                select: routineListSelect(),
            });
            // Toda rutina nace pendiente de validación; el evento queda en el
            // historial con su creador como actor.
            await tx.routineValidationHistory.create({
                data: {
                    idRoutine: created.idRoutine,
                    state: "Pendiente",
                    idActor: data.creatorId,
                    observations: "",
                },
            });
            return created;
        });
        return toBaseRecord(row);
    }

    async update(
        idRoutine: number,
        data: IUpdateRoutineData,
    ): Promise<IRoutineBaseRecord> {
        // Borrar y recrear las relaciones dentro de la misma transacción evita
        // choques con las claves compuestas y deja la rutina consistente.
        const [, , row] = await this.prisma.$transaction([
            this.prisma.routineBelongProgram.deleteMany({
                where: { idRoutine },
            }),
            this.prisma.includesExercise.deleteMany({
                where: { idRoutine },
            }),
            this.prisma.routine.update({
                where: { idRoutine },
                data: {
                    name: data.name,
                    strength: data.parameters.strength,
                    cardio: data.parameters.cardio,
                    flexibility: data.parameters.flexibility,
                    exercisesNumber: data.parameters.exercisesNumber,
                    routineBelongProgram: {
                        create: data.programIds.map((idProgram) => ({
                            idProgram,
                        })),
                    },
                    includesExercises: {
                        create: data.exerciseIds.map((idExercise) => ({
                            idExercise,
                        })),
                    },
                },
                select: routineListSelect(),
            }),
        ]);
        return toBaseRecord(row);
    }

    async hasActiveAssignment(idRoutine: number): Promise<boolean> {
        const total = await this.prisma.assignedRoutine.count({
            where: { idRoutine, state: "Activo" },
        });
        return total > 0;
    }

    async deactivateById(idRoutine: number): Promise<void> {
        await this.prisma.$transaction([
            // La rutina se conserva para no perder sesiones, historial y el
            // progreso de los clientes; solo se marca como eliminada
            // lógicamente.
            this.prisma.routine.updateMany({
                where: { idRoutine },
                data: { isDeleted: true },
            }),
            // Ninguna asignación debe seguir figurando como vigente en una
            // rutina retirada.
            this.prisma.assignedRoutine.updateMany({
                where: { idRoutine, state: "Activo" },
                data: { state: "Inactivo" },
            }),
            // Una rutina inactiva ya no puede recibir solicitudes de
            // asignación pendientes.
            this.prisma.assignmentRequest.deleteMany({
                where: { routineId: idRoutine },
            }),
        ]);
    }

    async deleteById(idRoutine: number): Promise<void> {
        await this.prisma.$transaction([
            // Las sesiones dependen de la asignación cliente-rutina y sus
            // ejercicios se eliminan en cascada al borrar la sesión.
            this.prisma.session.deleteMany({ where: { idRoutine } }),
            // Las solicitudes pendientes de asignación dejan de ser válidas
            // cuando la rutina ya no existe.
            this.prisma.assignmentRequest.deleteMany({
                where: { routineId: idRoutine },
            }),
            // Solo se llega aquí si ninguna asignación está activa; las
            // asignaciones históricas (inactivas o completadas) se eliminan
            // para poder borrar la rutina y conservar la integridad.
            this.prisma.assignedRoutine.deleteMany({ where: { idRoutine } }),
            this.prisma.adjustmentRequest.deleteMany({
                where: { idRoutine },
            }),
            this.prisma.isModification.deleteMany({
                where: {
                    OR: [
                        { originalRoutineId: idRoutine },
                        { modificatedRoutineId: idRoutine },
                    ],
                },
            }),
            this.prisma.validateRoutine.deleteMany({ where: { idRoutine } }),
            this.prisma.routineValidationHistory.deleteMany({
                where: { idRoutine },
            }),
            this.prisma.includesExercise.deleteMany({ where: { idRoutine } }),
            this.prisma.routineBelongProgram.deleteMany({
                where: { idRoutine },
            }),
            this.prisma.routine.deleteMany({ where: { idRoutine } }),
        ]);
    }

    async findAllIds(): Promise<number[]> {
        const rows = await this.prisma.routine.findMany({
            select: { idRoutine: true },
            orderBy: { idRoutine: "asc" },
        });
        return rows.map((row) => row.idRoutine);
    }
}
