import type {
    IRoutineAssignmentRequestFilters,
    IRoutineAssignmentRequestStatus,
} from "../../../../application/gateways/assignments/routine-assignment-request-gateway.js";
import type {
    RoutineAssignmentRequestType,
} from "../../../../domain/entities/assignments/routine-assignment-request.js";
import type { IRequestableRoutine } from "../../../../domain/entities/assignments/requestable-routine.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type {
    IRoutineAssignmentRequestDataSource,
    IRoutineAssignmentRequestRecord,
} from "../../../../interfaces/data-sources/assignments/routine-assignment-request-data-source.js";
import { Prisma, PrismaClient } from "../../generated/client.js";

const routineAssignmentRequestSelect = {
    idRequest: true,
    clientId: true,
    routineId: true,
    date: true,
    type: true,
    client: {
        select: {
            user: {
                select: {
                    name: true,
                },
            },
            programEnrollments: {
                select: {
                    idProgram: true,
                },
            },
        },
    },
    routine: {
        select: {
            name: true,
            routineBelongProgram: {
                select: {
                    idProgram: true,
                },
            },
        },
    },
} satisfies Prisma.AssignmentRequestSelect;

type RoutineAssignmentRequestRow = Prisma.AssignmentRequestGetPayload<{
    select: typeof routineAssignmentRequestSelect;
}>;

function toRecord(
    row: RoutineAssignmentRequestRow,
): IRoutineAssignmentRequestRecord {
    return {
        idRequest: row.idRequest,
        clientId: row.clientId,
        clientName: row.client.user.name ?? "",
        routineId: row.routineId,
        routineName: row.routine.name,
        date: row.date,
        type: row.type,
    };
}

// Programas en los que el cliente está inscrito y a los que pertenece la rutina.
function sharedProgramIds(row: RoutineAssignmentRequestRow): number[] {
    const enrolled = new Set(
        row.client.programEnrollments.map((enrollment) => enrollment.idProgram),
    );
    const shared = new Set<number>();
    for (const program of row.routine.routineBelongProgram) {
        if (enrolled.has(program.idProgram)) shared.add(program.idProgram);
    }
    return [...shared];
}

// Traduce date/dateRange a las cotas de fecha que entiende Prisma.
function dateWhere(
    filters: IRoutineAssignmentRequestFilters,
): { gte?: Date; lt?: Date } | undefined {
    if (filters.date !== undefined) {
        return { gte: filters.date.gte, lt: filters.date.lt };
    }
    if (filters.dateRange !== undefined) {
        const range: { gte?: Date; lt?: Date } = {};
        if (filters.dateRange.from !== undefined) {
            range.gte = filters.dateRange.from;
        }
        if (filters.dateRange.to !== undefined) {
            range.lt = filters.dateRange.to;
        }
        if (range.gte !== undefined || range.lt !== undefined) {
            return range;
        }
    }
    return undefined;
}

function routineAssignmentRequestOrderBy(
    filters: IRoutineAssignmentRequestFilters,
): Prisma.AssignmentRequestOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "desc";
    switch (filters.sortBy) {
        case "id":
            return [{ idRequest: dir }];
        case "clientName":
            return [
                { client: { user: { name: dir } } },
                { idRequest: "desc" },
            ];
        case "routineName":
            return [
                { routine: { name: dir } },
                { idRequest: "desc" },
            ];
        case "type":
            return [{ type: dir }, { idRequest: "desc" }];
        case "date":
        case undefined:
            return [{ date: dir }, { idRequest: "desc" }];
        default:
            return [{ date: dir }, { idRequest: "desc" }];
    }
}

export class PrismaRoutineAssignmentRequestDataSource
    implements IRoutineAssignmentRequestDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async isActiveClient(idClient: number): Promise<boolean> {
        const row = await this.prisma.client.findUnique({
            where: { idClient },
            select: { user: { select: { active: true } } },
        });
        return row?.user.active === true;
    }

    async findRoutinesSharingActiveProgram(
        idClient: number,
    ): Promise<readonly IRequestableRoutine[]> {
        const rows = await this.prisma.routine.findMany({
            where: {
                routineBelongProgram: {
                    some: {
                        trainingProgram: {
                            active: true,
                            programEnrollments: {
                                some: { idClient, state: "Activo" },
                            },
                        },
                    },
                },
            },
            select: {
                idRoutine: true,
                name: true,
                idCreator: true,
                creator: {
                    select: { user: { select: { name: true } } },
                },
                includesExercises: {
                    select: { exercise: { select: { name: true } } },
                },
                routineBelongProgram: {
                    where: {
                        trainingProgram: {
                            active: true,
                            programEnrollments: {
                                some: { idClient, state: "Activo" },
                            },
                        },
                    },
                    select: {
                        idProgram: true,
                        trainingProgram: { select: { name: true } },
                    },
                    orderBy: { idProgram: "asc" },
                },
            },
            // No es un listado ordenable, pero el orden alfabético hace que la
            // respuesta sea estable entre llamadas.
            orderBy: [{ name: "asc" }, { idRoutine: "asc" }],
        });
        return rows.map((row) => ({
            id: row.idRoutine,
            name: row.name,
            exercises: row.includesExercises
                .map((include) => include.exercise.name)
                .sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })),
            idCreator: row.idCreator,
            creatorName: row.creator.user.name ?? "Desconocido",
            programs: row.routineBelongProgram.map((program) => ({
                id: program.idProgram,
                name: program.trainingProgram.name,
            })),
        }));
    }

    async findRoutine(
        idRoutine: number,
    ): Promise<IRoutineAssignmentRequestStatus | null> {
        const row = await this.prisma.routine.findUnique({
            where: { idRoutine },
            select: {
                isDeleted: true,
                validateRoutine: {
                    select: {
                        approved: true,
                    },
                },
            },
        });
        if (row === null) return null;
        return {
            approved: row.validateRoutine?.approved === true,
            isDeleted: row.isDeleted,
        };
    }

    async isRoutineAssigned(
        idClient: number,
        idRoutine: number,
    ): Promise<boolean> {
        const row = await this.prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: { idClient, idRoutine } },
            select: { idClient: true },
        });
        return row !== null;
    }

    async findSharedPrograms(
        idClient: number,
        idRoutine: number,
    ): Promise<number[]> {
        const rows = await this.prisma.routineBelongProgram.findMany({
            where: {
                idRoutine,
                trainingProgram: {
                    // El programa debe seguir activo y el cliente conservar
                    // una inscripción Activa. Una baja o un programa pausado
                    // no permiten asignar la rutina.
                    active: true,
                    programEnrollments: {
                        some: { idClient, state: "Activo" },
                    },
                },
            },
            select: { idProgram: true },
        });
        return [...new Set(rows.map((row) => row.idProgram))];
    }

    async hasPermissionInAllPrograms(
        idTrainer: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        const uniquePrograms = [...new Set(programIds)];
        if (uniquePrograms.length === 0) return false;

        const attended = await this.attendedProgramIds(idTrainer);
        return uniquePrograms.every((idProgram) => attended.has(idProgram));
    }

    async exists(idClient: number, idRoutine: number): Promise<boolean> {
        const row = await this.prisma.assignmentRequest.findUnique({
            where: {
                clientId_routineId: {
                    clientId: idClient,
                    routineId: idRoutine,
                },
            },
            select: { idRequest: true },
        });
        return row !== null;
    }

    async create(
        idClient: number,
        idRoutine: number,
        date: Date,
        type: RoutineAssignmentRequestType,
    ): Promise<IRoutineAssignmentRequestRecord | null> {
        try {
            const row = await this.prisma.assignmentRequest.create({
                data: {
                    clientId: idClient,
                    routineId: idRoutine,
                    date,
                    type,
                },
                select: routineAssignmentRequestSelect,
            });
            return toRecord(row);
        } catch (error) {
            // La clave única (cliente, rutina) ya existía.
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002"
            ) {
                return null;
            }
            throw error;
        }
    }

    async findVisible(
        actor: IUserActor,
        filters: IRoutineAssignmentRequestFilters,
    ): Promise<IRoutineAssignmentRequestRecord[]> {
        const where: Prisma.AssignmentRequestWhereInput = {};

        if (actor.role === "CLIENT") {
            where.clientId = actor.idUser;
        }

        if (filters.search !== undefined) {
            where.OR = [
                {
                    client: {
                        user: {
                            name: {
                                contains: filters.search,
                                mode: "insensitive",
                            },
                        },
                    },
                },
                {
                    routine: {
                        name: {
                            contains: filters.search,
                            mode: "insensitive",
                        },
                    },
                },
            ];
        }

        if (filters.type !== undefined) {
            where.type = filters.type;
        }

        const date = dateWhere(filters);
        if (date !== undefined) {
            where.date = date;
        }

        const rows = await this.prisma.assignmentRequest.findMany({
            where,
            select: routineAssignmentRequestSelect,
            orderBy: routineAssignmentRequestOrderBy(filters),
        });

        if (actor.role === "ADMIN" || actor.role === "CLIENT") {
            return rows.map(toRecord);
        }

        // Un entrenador o jefe de sala solo ve las solicitudes que puede atender:
        // debe tener permiso en TODOS los programas compartidos.
        const attended = await this.attendedProgramIds(actor.idUser);
        return rows
            .filter((row) => {
                const shared = sharedProgramIds(row);
                return (
                    shared.length > 0 &&
                    shared.every((idProgram) => attended.has(idProgram))
                );
            })
            .map(toRecord);
    }

    async deleteById(
        idRequest: number,
        actor: IUserActor,
    ): Promise<boolean> {
        // ADMIN rechaza cualquiera; el cliente solo las suyas; un entrenador o jefe
        // de sala solo las solicitudes que puede atender por completo.
        const row = await this.prisma.assignmentRequest.findUnique({
            where: { idRequest },
            select: routineAssignmentRequestSelect,
        });
        if (row === null) return false;

        if (actor.role === "CLIENT" && row.clientId !== actor.idUser) {
            return false;
        }
        if (
            actor.role === "TRAINER" ||
            actor.role === "HEAD_TRAINER"
        ) {
            const shared = sharedProgramIds(row);
            const attended = await this.attendedProgramIds(actor.idUser);
            if (
                shared.length === 0 ||
                !shared.every((idProgram) => attended.has(idProgram))
            ) {
                return false;
            }
        }

        const result = await this.prisma.assignmentRequest.deleteMany({
            where: { idRequest },
        });
        return result.count > 0;
    }

    // Programas en los que el entrenador o jefe de sala puede generar o validar rutinas.
    private async attendedProgramIds(idTrainer: number): Promise<Set<number>> {
        const rows = await this.prisma.trainingProgram.findMany({
            where: {
                OR: [
                    {
                        generateRoutinePermission: {
                            some: { idTrainer },
                        },
                    },
                    {
                        validateRoutinePermission: {
                            some: { idTrainer },
                        },
                    },
                ],
            },
            select: { idProgram: true },
        });
        return new Set(rows.map((row) => row.idProgram));
    }
}
