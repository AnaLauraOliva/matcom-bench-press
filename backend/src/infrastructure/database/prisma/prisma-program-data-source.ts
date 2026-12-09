import {
    IProgramFilters,
    IProgramPagination,
} from "../../../application/gateways/program-gateway.js";
import { IUserActor } from "../../../domain/entities/user-actor.js";
import { ProgramAccessScope } from "../../../domain/policies/program-access-policy.js";
import {
    IProgramDataSource,
    IProgramRecord,
    IProgramRecordPage,
} from "../../../interfaces/data-sources/program-data-source.js";
import { Prisma, PrismaClient } from "../generated/client.js";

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
                idHeadTrainer: actorId,
            },
            select: {
                idHeadTrainer: true,
            },
        },
    }) satisfies Prisma.TrainingProgramSelect;

function programWhere(
    scope: ProgramAccessScope,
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

    switch (scope.kind) {
        case "all":
            //ADMIN: solo puede suceder que el filtro contradiga el permiso real del rol
            if (
                filters.canGenerate === false ||
                filters.canValidate === false
            ) {
                conditions.push({ idProgram: { lt: 0 } });
            }
            break;
        case "generation":
            conditions.push({
                generateRoutinePermission: {
                    some: { idTrainer: scope.idTrainer },
                },
            });
            if (filters.canGenerate === false) {
                conditions.push({ idProgram: { lt: 0 } });
            }
            if (filters.canValidate === true) {
                conditions.push({
                    validateRoutinePermission: {
                        some: { idHeadTrainer: scope.idTrainer },
                    },
                });
            } else if (filters.canValidate === false) {
                conditions.push({
                    validateRoutinePermission: {
                        none: { idHeadTrainer: scope.idTrainer },
                    },
                });
            }
            break;
        case "any":
            // El scope ya exige generar o validar
            conditions.push({
                OR: [
                    {
                        generateRoutinePermission: {
                            some: { idTrainer: scope.idTrainer },
                        },
                    },
                    {
                        validateRoutinePermission: {
                            some: { idHeadTrainer: scope.idTrainer },
                        },
                    },
                ],
            });
            if (filters.canGenerate === true) {
                conditions.push({
                    generateRoutinePermission: {
                        some: { idTrainer: scope.idTrainer },
                    },
                });
            } else if (filters.canGenerate === false) {
                conditions.push({
                    generateRoutinePermission: {
                        none: { idTrainer: scope.idTrainer },
                    },
                });
            }
            if (filters.canValidate === true) {
                conditions.push({
                    validateRoutinePermission: {
                        some: { idHeadTrainer: scope.idTrainer },
                    },
                });
            } else if (filters.canValidate === false) {
                conditions.push({
                    validateRoutinePermission: {
                        none: { idHeadTrainer: scope.idTrainer },
                    },
                });
            }
            break;
        case "none":
            conditions.push({ idProgram: { lt: 0 } });
            break;
    }
    return conditions.length === 0 ? {} : { AND: conditions };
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
        routineCount: row._count.routineBelongPrograms, // cantidad de rutinas por programa
        enrolledClientsCount: row._count.programEnrollments, // cantidad de clientes inscritos al programa
        hasGenerationPermission: row.generateRoutinePermission.length > 0,
        hasValidationPermission: row.validateRoutinePermission.length > 0,
    };
}
export class PrismaProgramDataSource implements IProgramDataSource {
    constructor(private readonly prisma: PrismaClient) {}
    async findManyByScope(
        scope: ProgramAccessScope,
        filters: IProgramFilters,
        { page, limit }: IProgramPagination,
    ): Promise<IProgramRecordPage> {
        const actorId = "idTrainer" in scope ? scope.idTrainer : -1;
        const where = programWhere(scope, filters);
        const [rows, total] = await Promise.all([
            this.prisma.trainingProgram.findMany({
                where,
                select: programListSelectBase(actorId),
                orderBy: [{ active: "desc" }, { name: "asc" }],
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
        idProgram: number,
        actor: IUserActor,
    ): Promise<IProgramRecord | null> {
        const row = await this.prisma.trainingProgram.findUnique({
            where: {idProgram},
            select: programListSelectBase(actor.idUser),
        });
        return row? toProgramRecord(row) : null;
    }
}
