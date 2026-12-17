import { VALIDATED_STATES } from "../../../../domain/entities/validation/validated-routine.js";
import type {
    IValidatedRoutinePageQuery,
    IValidatedRoutineQuery,
    IValidatedRoutineRecord,
    IValidationDailyCountRecord,
    IValidatorRecord,
    IValidatorRoutinesDataSource,
} from "../../../../interfaces/data-sources/validation/validator-routines-data-source.js";
import type { Prisma } from "../../generated/client.js";
import type { PrismaClient } from "../prisma-client.js";

// Lee Historial_Validacion_Rutina: cada fila es un evento y el revisor es el actor
// "Validada" = evento Aprobada o Rechazada (se excluye Pendiente)
export class PrismaValidatorRoutinesDataSource
    implements IValidatorRoutinesDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findValidator(idValidator: number): Promise<IValidatorRecord | null> {
        const row = await this.prisma.headTrainer.findUnique({
            where: { idHeadTrainer: idValidator },
            select: {
                idHeadTrainer: true,
                trainer: { select: { user: { select: { name: true } } } },
            },
        });
        if (!row) return null;
        return {
            idValidator: row.idHeadTrainer,
            name: row.trainer.user.name,
        };
    }

    async findPage(
        idValidator: number,
        query: IValidatedRoutinePageQuery,
    ): Promise<{
        readonly rows: readonly IValidatedRoutineRecord[];
        readonly total: number;
    }> {
        const where = buildWhere(idValidator, query);

        // Los programas viven en una relación a varios; para ordenar por sus
        // nombres se trae todo el conjunto filtrado y se pagina en memoria.
        if (query.sortBy === "programs") {
            const rows = await this.prisma.routineValidationHistory.findMany({
                where,
                select: {
                    idValidation: true,
                    idRoutine: true,
                    state: true,
                    date: true,
                    observations: true,
                    routine: {
                        select: {
                            name: true,
                            routineBelongProgram: {
                                select: {
                                    trainingProgram: {
                                        select: { idProgram: true, name: true },
                                    },
                                },
                            },
                        },
                    },
                },
                orderBy: [{ date: "desc" }, { idValidation: "desc" }],
            });
            const direction = query.sortOrder === "asc" ? 1 : -1;
            const records = rows
                .map((row) => ({
                    idValidation: row.idValidation,
                    idRoutine: row.idRoutine,
                    routineName: row.routine.name,
                    programs: row.routine.routineBelongProgram
                        .map(({ trainingProgram }) => ({
                            idProgram: trainingProgram.idProgram,
                            name: trainingProgram.name,
                        }))
                        .sort((a, b) =>
                            a.name.localeCompare(b.name, "es", {
                                sensitivity: "base",
                            }),
                        ),
                    state: row.state,
                    date: row.date,
                    observations: row.observations,
                }))
                .sort(
                    (a, b) =>
                        a.programs
                            .map((program) => program.name)
                            .join(", ")
                            .localeCompare(
                                b.programs
                                    .map((program) => program.name)
                                    .join(", "),
                                "es",
                                { sensitivity: "base" },
                            ) *
                            direction ||
                        b.date.getTime() - a.date.getTime() ||
                        b.idValidation - a.idValidation,
                );
            return {
                total: records.length,
                rows: records.slice(query.skip, query.skip + query.take),
            };
        }

        const orderBy = validatedRoutineOrderBy(query);
        const [total, rows] = await Promise.all([
            this.prisma.routineValidationHistory.count({ where }),
            this.prisma.routineValidationHistory.findMany({
                where,
                select: {
                    idValidation: true,
                    idRoutine: true,
                    state: true,
                    date: true,
                    observations: true,
                    routine: {
                        select: {
                            name: true,
                            routineBelongProgram: {
                                select: {
                                    trainingProgram: {
                                        select: { idProgram: true, name: true },
                                    },
                                },
                            },
                        },
                    },
                },
                // idValidation desempata para que la paginación sea estable
                orderBy,
                skip: query.skip,
                take: query.take,
            }),
        ]);

        return {
            total,
            rows: rows.map((row) => ({
                idValidation: row.idValidation,
                idRoutine: row.idRoutine,
                routineName: row.routine.name,
                programs: row.routine.routineBelongProgram.map(
                    ({ trainingProgram }) => ({
                        idProgram: trainingProgram.idProgram,
                        name: trainingProgram.name,
                    }),
                ),
                state: row.state,
                date: row.date,
                observations: row.observations,
            })),
        };
    }

    async countByDayAndState(
        idValidator: number,
        query: IValidatedRoutineQuery,
    ): Promise<readonly IValidationDailyCountRecord[]> {
        const groups = await this.prisma.routineValidationHistory.groupBy({
            by: ["date", "state"],
            where: buildWhere(idValidator, query),
            _count: { _all: true },
        });
        return groups.map((group) => ({
            date: group.date,
            state: group.state,
            count: group._count._all,
        }));
    }
}

function validatedRoutineOrderBy(
    query: IValidatedRoutinePageQuery,
): Prisma.RoutineValidationHistoryOrderByWithRelationInput[] {
    const dir = query.sortOrder;
    switch (query.sortBy) {
        case "validationId":
            return [{ idValidation: dir }];
        case "routineName":
            return [{ routine: { name: dir } }, { idValidation: "desc" }];
        case "state":
            return [{ state: dir }, { idValidation: "desc" }];
        case "observations":
            return [{ observations: dir }, { idValidation: "desc" }];
        case "programs":
        case "date":
        case undefined:
            return [{ date: dir }, { idValidation: dir }];
    }
}

function buildWhere(idValidator: number, query: IValidatedRoutineQuery) {
    return {
        idActor: idValidator,
        state: query.state ?? { in: [...VALIDATED_STATES] },
        ...(query.dateFrom || query.dateTo
            ? {
                  date: {
                      ...(query.dateFrom ? { gte: query.dateFrom } : {}),
                      ...(query.dateTo ? { lte: query.dateTo } : {}),
                  },
              }
            : {}),
    };
}
