import type {
    IEnrollmentRequestFilters,
    IProgramEnrollmentRequestStatus,
} from "../../../../application/gateways/enrollments/enrollment-request-gateway.js";
import type {
    EnrollmentRequestType,
} from "../../../../domain/entities/enrollments/enrollment-request.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type {
    IEnrollmentRequestDataSource,
    IEnrollmentRequestRecord,
} from "../../../../interfaces/data-sources/enrollments/enrollment-request-data-source.js";
import { Prisma, PrismaClient } from "../../generated/client.js";

const enrollmentRequestSelect = {
    idRequest: true,
    clientId: true,
    trainingProgramId: true,
    date: true,
    type: true,
    client: {
        select: {
            user: {
                select: {
                    name: true,
                },
            },
        },
    },
    trainingProgram: {
        select: {
            name: true,
        },
    },
} satisfies Prisma.EnrollmentRequestSelect;

type EnrollmentRequestRow = Prisma.EnrollmentRequestGetPayload<{
    select: typeof enrollmentRequestSelect;
}>;

function toRecord(row: EnrollmentRequestRow): IEnrollmentRequestRecord {
    return {
        idRequest: row.idRequest,
        clientId: row.clientId,
        clientName: row.client.user.name ?? "",
        programId: row.trainingProgramId,
        programName: row.trainingProgram.name,
        date: row.date,
        type: row.type,
    };
}

// El actor atiende el programa si tiene permiso de generación o validación.
function attendedProgramWhere(
    actor: IUserActor,
): Prisma.TrainingProgramWhereInput {
    return {
        OR: [
            {
                generateRoutinePermission: {
                    some: { idTrainer: actor.idUser },
                },
            },
            {
                validateRoutinePermission: {
                    some: { idTrainer: actor.idUser },
                },
            },
        ],
    };
}

// Traduce date/dateRange a las cotas de fecha que entiende Prisma.
function dateWhere(
    filters: IEnrollmentRequestFilters,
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

function enrollmentRequestOrderBy(
    filters: IEnrollmentRequestFilters,
): Prisma.EnrollmentRequestOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "desc";
    switch (filters.sortBy) {
        case "id":
            return [{ idRequest: dir }];
        case "clientName":
            return [
                { client: { user: { name: dir } } },
                { idRequest: "desc" },
            ];
        case "programName":
            return [
                { trainingProgram: { name: dir } },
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

export class PrismaEnrollmentRequestDataSource
    implements IEnrollmentRequestDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async isActiveClient(idClient: number): Promise<boolean> {
        const row = await this.prisma.client.findUnique({
            where: { idClient },
            select: { user: { select: { active: true } } },
        });
        return row?.user.active === true;
    }

    async findActivePrograms() {
        const rows = await this.prisma.trainingProgram.findMany({
            where: { active: true },
            select: { idProgram: true, name: true },
            // No es un listado ordenable, pero el orden alfabético hace que la
            // respuesta sea estable entre llamadas.
            orderBy: [{ name: "asc" }, { idProgram: "asc" }],
        });
        return rows.map((row) => ({ id: row.idProgram, name: row.name }));
    }

    findProgram(
        idProgram: number,
    ): Promise<IProgramEnrollmentRequestStatus | null> {
        return this.prisma.trainingProgram.findUnique({
            where: { idProgram },
            select: { active: true },
        });
    }

    async exists(idClient: number, idProgram: number): Promise<boolean> {
        const row = await this.prisma.enrollmentRequest.findUnique({
            where: {
                clientId_trainingProgramId: {
                    clientId: idClient,
                    trainingProgramId: idProgram,
                },
            },
            select: { idRequest: true },
        });
        return row !== null;
    }

    async create(
        idClient: number,
        idProgram: number,
        date: Date,
        type: EnrollmentRequestType,
    ): Promise<IEnrollmentRequestRecord | null> {
        try {
            const row = await this.prisma.enrollmentRequest.create({
                data: {
                    clientId: idClient,
                    trainingProgramId: idProgram,
                    date,
                    type,
                },
                select: enrollmentRequestSelect,
            });
            return toRecord(row);
        } catch (error) {
            // La clave única (cliente, programa) ya existía.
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
        filters: IEnrollmentRequestFilters,
    ): Promise<IEnrollmentRequestRecord[]> {
        const where: Prisma.EnrollmentRequestWhereInput = {};

        if (actor.role === "CLIENT") {
            where.clientId = actor.idUser;
        } else if (
            actor.role === "TRAINER" ||
            actor.role === "HEAD_TRAINER"
        ) {
            where.trainingProgram = attendedProgramWhere(actor);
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
                    trainingProgram: {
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

        const rows = await this.prisma.enrollmentRequest.findMany({
            where,
            select: enrollmentRequestSelect,
            orderBy: enrollmentRequestOrderBy(filters),
        });
        return rows.map(toRecord);
    }

    async deleteById(
        idRequest: number,
        actor: IUserActor,
    ): Promise<boolean> {
        // ADMIN rechaza cualquiera; el cliente solo las suyas; un entrenador o jefe
        // de sala solo las de los programas que atiende.
        const where: Prisma.EnrollmentRequestWhereInput = { idRequest };
        if (actor.role === "CLIENT") {
            where.clientId = actor.idUser;
        } else if (
            actor.role === "TRAINER" ||
            actor.role === "HEAD_TRAINER"
        ) {
            where.trainingProgram = attendedProgramWhere(actor);
        }
        const result = await this.prisma.enrollmentRequest.deleteMany({
            where,
        });
        return result.count > 0;
    }
}
