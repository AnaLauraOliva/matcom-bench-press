import {
    IProgramFilters,
    IProgramPagination,
} from "../../../../application/gateways/programs/program-gateway.js";
import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import {
    IProgramDataSource,
    IProgramRecord,
    IProgramRecordPage,
} from "../../../../interfaces/data-sources/programs/program-data-source.js";
import { Prisma, PrismaClient } from "../../generated/client.js";

const programListSelectBase = (actorId: number) =>
    ({
        idProgram: true,
        name: true,
        objective: true,
        description: true,
        active: true,
        _count: {
            select: {
                routineBelongPrograms: true,
                programEnrollments: true,
            },
        },
        generateRoutinePermission: {
            where: {
                idTrainer: actorId,
            },
            select: {
                idTrainer: true,
            },
        },
        validateRoutinePermission: {
            where: {
                idTrainer: actorId,
            },
            select: {
                idTrainer: true,
            },
        },
    }) satisfies Prisma.TrainingProgramSelect;

// El admin y el cliente no existen en Puede_Generar_Rutina ni en
// Puede_Validar_Rutina, así que se usa -1 para dejar ambos arreglos vacíos.
function actorTrainerId(actor: IUserActor): number {
    return actor.role === "TRAINER" || actor.role === "HEAD_TRAINER"
        ? actor.idUser
        : -1;
}

// Todos los usuarios ven todos los programas. Los filtros de permiso se
// resuelven contra las tablas reales de permisos del actor.
function programWhere(
    actor: IUserActor,
    filters: IProgramFilters,
): Prisma.TrainingProgramWhereInput {
    const conditions: Prisma.TrainingProgramWhereInput[] = [];
    if (filters.search !== undefined) {
        conditions.push({
            OR: [
                { name: { contains: filters.search, mode: "insensitive" } },
                {
                    objective: {
                        contains: filters.search,
                        mode: "insensitive",
                    },
                },
                {
                    description: {
                        contains: filters.search,
                        mode: "insensitive",
                    },
                },
            ],
        });
    }
    if (filters.active !== undefined) {
        conditions.push({ active: filters.active });
    }

    if (actor.role === "ADMIN") {
        // El admin no tiene ninguno de los dos permisos en todos los programas: pedir que
        // los tenga es imposible.
        if (filters.canGenerate === true || filters.canValidate === true) {
            conditions.push({ idProgram: { lt: 0 } });
        }
    } else if (actor.role === "CLIENT") {
        // El cliente no tiene ninguno de los dos permisos.
        if (filters.canGenerate === true || filters.canValidate === true) {
            conditions.push({ idProgram: { lt: 0 } });
        }
    } else {
        // TRAINER y HEAD_TRAINER: ambos roles pueden aparecer tanto en la
        // tabla de generación como en la de validación.
        if (filters.canGenerate === true) {
            conditions.push({
                generateRoutinePermission: {
                    some: { idTrainer: actor.idUser },
                },
            });
        } else if (filters.canGenerate === false) {
            conditions.push({
                generateRoutinePermission: {
                    none: { idTrainer: actor.idUser },
                },
            });
        }
        if (filters.canValidate === true) {
            conditions.push({
                validateRoutinePermission: {
                    some: { idTrainer: actor.idUser },
                },
            });
        } else if (filters.canValidate === false) {
            conditions.push({
                validateRoutinePermission: {
                    none: { idTrainer: actor.idUser },
                },
            });
        }
    }

    return conditions.length === 0 ? {} : { AND: conditions };
}

function programOrderBy(
    filters: IProgramFilters,
): Prisma.TrainingProgramOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "asc";
    switch (filters.sortBy) {
        case "programId":
            return [{ idProgram: dir }];
        case "description":
            return [{ description: dir }, { idProgram: "asc" }];
        case "objective":
            return [{ objective: dir }, { idProgram: "asc" }];
        case "active":
            return [{ active: dir }, { name: "asc" }, { idProgram: "asc" }];
        case "routineCount":
            return [
                { routineBelongPrograms: { _count: dir } },
                { name: "asc" },
                { idProgram: "asc" },
            ];
        case "enrolledClientsCount":
            return [
                { programEnrollments: { _count: dir } },
                { name: "asc" },
                { idProgram: "asc" },
            ];
        case "name":
        case undefined:
            return [{ name: dir }, { idProgram: "asc" }];
        // "attends" se resuelve en memoria porque combina dos permisos.
        case "attends":
            return [{ name: "asc" }, { idProgram: "asc" }];
    }
}

function toProgramRecord(
    row: Prisma.TrainingProgramGetPayload<{
        select: ReturnType<typeof programListSelectBase>;
    }>,
): IProgramRecord {
    return {
        idProgram: row.idProgram,
        name: row.name,
        objective: row.objective,
        description: row.description,
        active: row.active,
        routineCount: row._count.routineBelongPrograms,
        enrolledClientsCount: row._count.programEnrollments,
        hasGenerationPermission: row.generateRoutinePermission.length > 0,
        hasValidationPermission: row.validateRoutinePermission.length > 0,
    };
}

export class PrismaProgramDataSource implements IProgramDataSource {
    constructor(private readonly prisma: PrismaClient) {}
    async findMany(
        actor: IUserActor,
        filters: IProgramFilters,
        { page, limit }: IProgramPagination,
    ): Promise<IProgramRecordPage> {
        const where = programWhere(actor, filters);

        // "attends" depende de dos tablas de permisos; se ordena en memoria
        // sobre todo el conjunto filtrado para que la paginación sea correcta.
        if (filters.sortBy === "attends") {
            const rows = await this.prisma.trainingProgram.findMany({
                where,
                select: programListSelectBase(actorTrainerId(actor)),
                orderBy: [{ name: "asc" }, { idProgram: "asc" }],
            });
            const records = rows.map(toProgramRecord);
            const direction = filters.sortOrder === "desc" ? -1 : 1;
            // Para ADMIN y CLIENT `attends` siempre es false; el orden queda
            // empatado y se desempata por nombre, igual que en el resto.
            const attendsValue = (record: IProgramRecord): boolean =>
                actor.role === "TRAINER" || actor.role === "HEAD_TRAINER"
                    ? record.hasGenerationPermission ||
                      record.hasValidationPermission
                    : false;
            records.sort((a, b) => {
                const aAttends = attendsValue(a);
                const bAttends = attendsValue(b);
                return (
                    (Number(aAttends) - Number(bAttends)) * direction ||
                    a.name.localeCompare(b.name) ||
                    a.idProgram - b.idProgram
                );
            });
            return {
                records: records.slice((page - 1) * limit, page * limit),
                total: records.length,
            };
        }

        const [rows, total] = await Promise.all([
            this.prisma.trainingProgram.findMany({
                where,
                select: programListSelectBase(actorTrainerId(actor)),
                orderBy: filters.sortBy
                    ? programOrderBy(filters)
                    : [{ active: "desc" }, { name: "asc" }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.trainingProgram.count({ where }),
        ]);
        return {
            records: rows.map(toProgramRecord),
            total,
        };
    }
    async findByIdWithAccess(
        actor: IUserActor,
        idProgram: number,
    ): Promise<IProgramRecord | null> {
        const row = await this.prisma.trainingProgram.findUnique({
            where: { idProgram },
            select: programListSelectBase(actorTrainerId(actor)),
        });
        return row ? toProgramRecord(row) : null;
    }
}
