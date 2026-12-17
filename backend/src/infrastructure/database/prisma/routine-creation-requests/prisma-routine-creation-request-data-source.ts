import type {
    IRoutineCreationRequestFilters,
    IProgramStatus,
} from "../../../../application/gateways/routine-creation-requests/routine-creation-request-gateway.js";
import {
    INITIAL_ROUTINE_CREATION_REQUEST_STATE,
    isRoutineCreationRequestState,
    type IRoutineCreationRequestProgram,
    type RoutineCreationRequestState,
} from "../../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type {
    IRoutineCreationRequestDataSource,
    IRoutineCreationRequestRecord,
} from "../../../../interfaces/data-sources/routine-creation-requests/routine-creation-request-data-source.js";
import { Prisma, PrismaClient } from "../../generated/client.js";

const routineCreationRequestSelect = {
    idRequest: true,
    idHeadTrainer: true,
    message: true,
    state: true,
    date: true,
    headTrainer: {
        select: {
            trainer: {
                select: {
                    user: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    },
    programs: {
        select: {
            idProgram: true,
            program: {
                select: {
                    name: true,
                },
            },
        },
    },
} satisfies Prisma.RoutineCreationRequestSelect;

type RoutineCreationRequestRow = Prisma.RoutineCreationRequestGetPayload<{
    select: typeof routineCreationRequestSelect;
}>;

const collator = new Intl.Collator("es", {
    sensitivity: "base",
    numeric: true,
});

function toPrograms(
    row: RoutineCreationRequestRow,
): IRoutineCreationRequestProgram[] {
    return row.programs
        .map((program) => ({
            id: program.idProgram,
            name: program.program.name,
        }))
        .sort((a, b) => collator.compare(a.name, b.name));
}

function toRecord(
    row: RoutineCreationRequestRow,
): IRoutineCreationRequestRecord {
    if (!isRoutineCreationRequestState(row.state)) {
        throw new Error(
            `Estado de solicitud de creación de rutina desconocido: ${row.state}`,
        );
    }
    return {
        idRequest: row.idRequest,
        headTrainerId: row.idHeadTrainer,
        headTrainerName: row.headTrainer.trainer.user.name ?? "",
        message: row.message,
        programs: toPrograms(row),
        state: row.state,
        date: row.date,
    };
}

// Traduce date/dateRange a las cotas de fecha que entiende Prisma.
function dateWhere(
    filters: IRoutineCreationRequestFilters,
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

function textFilter(value: string): Prisma.StringFilter {
    return { contains: value, mode: "insensitive" };
}

function buildWhere(
    filters: IRoutineCreationRequestFilters,
): Prisma.RoutineCreationRequestWhereInput {
    const where: Prisma.RoutineCreationRequestWhereInput = {};
    const and: Prisma.RoutineCreationRequestWhereInput[] = [];

    if (filters.search !== undefined) {
        and.push({
            OR: [
                {
                    headTrainer: {
                        trainer: {
                            user: { name: textFilter(filters.search) },
                        },
                    },
                },
                { message: textFilter(filters.search) },
                {
                    programs: {
                        some: {
                            program: { name: textFilter(filters.search) },
                        },
                    },
                },
            ],
        });
    }

    if (filters.headTrainerName !== undefined) {
        and.push({
            headTrainer: {
                trainer: {
                    user: { name: textFilter(filters.headTrainerName) },
                },
            },
        });
    }

    if (filters.message !== undefined) {
        and.push({ message: textFilter(filters.message) });
    }

    if (filters.programName !== undefined) {
        and.push({
            programs: {
                some: {
                    program: { name: textFilter(filters.programName) },
                },
            },
        });
    }

    if (filters.state !== undefined) {
        and.push({ state: filters.state });
    }

    const date = dateWhere(filters);
    if (date !== undefined) {
        and.push({ date });
    }

    if (and.length > 0) where.AND = and;
    return where;
}

function sortedProgramNames(record: IRoutineCreationRequestRecord): string {
    return record.programs
        .map((program) => program.name)
        .sort((a, b) => collator.compare(a, b))
        .join(", ");
}

function compareRecords(
    a: IRoutineCreationRequestRecord,
    b: IRoutineCreationRequestRecord,
    field: NonNullable<IRoutineCreationRequestFilters["sortBy"]>,
): number {
    switch (field) {
        case "headTrainerName":
            return collator.compare(a.headTrainerName, b.headTrainerName);
        case "message":
            return collator.compare(a.message, b.message);
        case "programName":
            return collator.compare(
                sortedProgramNames(a),
                sortedProgramNames(b),
            );
        case "state":
            return collator.compare(a.state, b.state);
        case "date":
            return a.date.getTime() - b.date.getTime();
    }
}

function sortRecords(
    records: IRoutineCreationRequestRecord[],
    filters: IRoutineCreationRequestFilters,
): IRoutineCreationRequestRecord[] {
    const field = filters.sortBy ?? "date";
    const direction = filters.sortOrder ?? "desc";
    return records.sort((a, b) => {
        const comparison = compareRecords(a, b, field);
        if (comparison !== 0) {
            return direction === "asc" ? comparison : -comparison;
        }
        // Desempate estable: la solicitud más reciente primero.
        return b.idRequest - a.idRequest;
    });
}

export class PrismaRoutineCreationRequestDataSource
    implements IRoutineCreationRequestDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findPrograms(
        programIds: readonly number[],
    ): Promise<IProgramStatus[]> {
        const unique = [...new Set(programIds)];
        if (unique.length === 0) return [];
        return this.prisma.trainingProgram.findMany({
            where: { idProgram: { in: unique } },
            select: { idProgram: true, name: true, active: true },
        }).then((rows) =>
            rows.map((row) => ({
                id: row.idProgram,
                name: row.name,
                active: row.active,
            })),
        );
    }

    async hasValidationPermissionInAll(
        headTrainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return this.hasPermissionInAll(
            headTrainerId,
            programIds,
            "validateRoutinePermission",
        );
    }

    async hasGenerationPermissionInAll(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return this.hasPermissionInAll(
            trainerId,
            programIds,
            "generateRoutinePermission",
        );
    }

    async create(
        headTrainerId: number,
        message: string,
        programIds: readonly number[],
        date: Date,
    ): Promise<IRoutineCreationRequestRecord> {
        const unique = [...new Set(programIds)];
        const row = await this.prisma.routineCreationRequest.create({
            data: {
                idHeadTrainer: headTrainerId,
                message,
                state: INITIAL_ROUTINE_CREATION_REQUEST_STATE,
                date,
                programs: {
                    create: unique.map((idProgram) => ({ idProgram })),
                },
            },
            select: routineCreationRequestSelect,
        });
        return toRecord(row);
    }

    async findVisible(
        actor: IUserActor,
        filters: IRoutineCreationRequestFilters,
    ): Promise<IRoutineCreationRequestRecord[]> {
        if (actor.role === "CLIENT") return [];

        const rows = await this.prisma.routineCreationRequest.findMany({
            where: buildWhere(filters),
            select: routineCreationRequestSelect,
        });

        let visible = rows;
        if (actor.role !== "ADMIN") {
            const generated = await this.generationProgramIds(actor.idUser);
            visible = rows.filter((row) => {
                // El jefe de sala creador ve todas sus solicitudes, en cualquier estado.
                if (
                    actor.role === "HEAD_TRAINER" &&
                    row.idHeadTrainer === actor.idUser
                ) {
                    return true;
                }
                // Los demás entrenadores/jefes solo ven pendientes que puedan
                // atender: permiso de generación en TODOS sus programas.
                if (row.state !== "PENDIENTE") return false;
                return (
                    row.programs.length > 0 &&
                    row.programs.every((program) =>
                        generated.has(program.idProgram),
                    )
                );
            });
        }

        return sortRecords(visible.map(toRecord), filters);
    }

    async findById(
        id: number,
    ): Promise<IRoutineCreationRequestRecord | null> {
        const row = await this.prisma.routineCreationRequest.findUnique({
            where: { idRequest: id },
            select: routineCreationRequestSelect,
        });
        return row === null ? null : toRecord(row);
    }

    async changeState(
        id: number,
        expectedState: RoutineCreationRequestState,
        newState: RoutineCreationRequestState,
    ): Promise<IRoutineCreationRequestRecord | null> {
        const result = await this.prisma.routineCreationRequest.updateMany({
            where: { idRequest: id, state: expectedState },
            data: { state: newState },
        });
        if (result.count === 0) return null;
        return this.findById(id);
    }

    private async hasPermissionInAll(
        trainerId: number,
        programIds: readonly number[],
        permission: "generateRoutinePermission" | "validateRoutinePermission",
    ): Promise<boolean> {
        const unique = [...new Set(programIds)];
        if (unique.length === 0) return false;
        const count =
            permission === "generateRoutinePermission"
                ? await this.prisma.generateRoutinePermission.count({
                      where: {
                          idTrainer: trainerId,
                          idProgram: { in: unique },
                      },
                  })
                : await this.prisma.validateRoutinePermission.count({
                      where: {
                          idTrainer: trainerId,
                          idProgram: { in: unique },
                      },
                  });
        return count === unique.length;
    }

    // Programas en los que el entrenador o jefe de sala puede generar rutinas.
    private async generationProgramIds(
        trainerId: number,
    ): Promise<Set<number>> {
        const rows = await this.prisma.generateRoutinePermission.findMany({
            where: { idTrainer: trainerId },
            select: { idProgram: true },
        });
        return new Set(rows.map((row) => row.idProgram));
    }
}
