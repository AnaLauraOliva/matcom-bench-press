import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    IProgressClientRecord,
    IProgressProgramRecord,
    IProgressReportDataSource,
    IProgressReportQuery,
    IProgressSessionRecord,
} from "../../../../interfaces/data-sources/reports/progress-report-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

const progressSessionSelect = {
    idSession: true,
    idClient: true,
    idRoutine: true,
    date: true,
    duration: true,
    completionRate: true,
    totalRoutineExercises: true,
    sessionExercises: {
        select: { completed: true },
    },
    assignedRoutine: {
        select: {
            client: {
                select: {
                    user: { select: { name: true } },
                    // Solo se atribuye progreso a programas en los que el
                    // cliente está inscrito.
                    programEnrollments: { select: { idProgram: true } },
                },
            },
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
    },
} satisfies Prisma.SessionSelect;

type ProgressSessionRow = Prisma.SessionGetPayload<{
    select: typeof progressSessionSelect;
}>;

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

function buildWhere(
    scope: SessionAccessScope,
    query: IProgressReportQuery,
): Prisma.SessionWhereInput {
    const conditions: Prisma.SessionWhereInput[] = [
        buildVisibilityWhere(scope),
    ];

    if (query.clientId !== undefined) {
        conditions.push({ idClient: query.clientId });
    }
    if (query.routineId !== undefined) {
        conditions.push({ idRoutine: query.routineId });
    }
    if (query.programId !== undefined) {
        conditions.push({
            assignedRoutine: {
                // El cliente debe haber recibido el programa; no basta con que
                // la rutina pertenezca a él.
                client: {
                    programEnrollments: {
                        some: { idProgram: query.programId },
                    },
                },
                routine: {
                    routineBelongProgram: {
                        some: { idProgram: query.programId },
                    },
                },
            },
        });
    }
    if (query.dateFrom !== undefined) {
        conditions.push({ date: { gte: query.dateFrom } });
    }
    if (query.dateTo !== undefined) {
        conditions.push({ date: { lte: query.dateTo } });
    }

    return { AND: conditions };
}

function clientVisibilityWhere(
    scope: SessionAccessScope,
): Prisma.ClientWhereInput {
    switch (scope.kind) {
        case "all":
            return {};
        case "client":
            return { idClient: scope.idClient };
        case "programs":
            // Un entrenador solo puede consultar clientes inscritos en los
            // programas donde tiene permiso de generación o validación.
            return {
                programEnrollments: {
                    some: { program: accessiblePrograms(scope) },
                },
            };
    }
}

function toRecord(row: ProgressSessionRow): IProgressSessionRecord {
    const completedExercises = row.sessionExercises.filter(
        (exercise) => exercise.completed,
    ).length;
    const enrolledProgramIds = new Set(
        row.assignedRoutine.client.programEnrollments.map(
            (enrollment) => enrollment.idProgram,
        ),
    );
    const programs = row.assignedRoutine.routine.routineBelongProgram
        .map((item) => ({
            id: item.trainingProgram.idProgram,
            name: item.trainingProgram.name,
        }))
        // Una rutina puede pertenecer a varios programas, pero el progreso
        // solo se atribuye a los programas que el cliente tiene asignados.
        .filter((program) => enrolledProgramIds.has(program.id))
        .sort((a, b) => a.id - b.id);
    return {
        idSession: row.idSession,
        idClient: row.idClient,
        clientName: row.assignedRoutine.client.user.name ?? "Desconocido",
        idRoutine: row.idRoutine,
        routineName: row.assignedRoutine.routine.name,
        programs,
        date: row.date,
        duration: row.duration,
        completionRate: Number(row.completionRate),
        executedExercises: row.sessionExercises.length,
        completedExercises,
        totalRoutineExercises: row.totalRoutineExercises,
    };
}

/** Implementación Prisma del reporte de progreso basado en sesiones. */
export class PrismaProgressReportDataSource
    implements IProgressReportDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findClient(
        scope: SessionAccessScope,
        clientId: number,
    ): Promise<IProgressClientRecord | null> {
        const row = await this.prisma.client.findFirst({
            where: {
                AND: [
                    { idClient: clientId },
                    { user: { name: { not: null } } },
                    clientVisibilityWhere(scope),
                ],
            },
            select: {
                idClient: true,
                user: { select: { name: true } },
            },
        });
        if (row === null) return null;
        return {
            idClient: row.idClient,
            name: row.user.name ?? "Desconocido",
        };
    }

    async findSessions(
        scope: SessionAccessScope,
        query: IProgressReportQuery,
    ): Promise<readonly IProgressSessionRecord[]> {
        const rows = await this.prisma.session.findMany({
            where: buildWhere(scope, query),
            select: progressSessionSelect,
            orderBy: [{ date: "asc" }, { idSession: "asc" }],
        });
        return rows.map(toRecord);
    }

    // Programas que se muestran en byProgram. Con cliente se usan sus
    // inscripciones (programas recibidos); sin cliente, los programas del
    // alcance del actor. En ambos casos se incluyen programas sin sesiones.
    async findPrograms(
        scope: SessionAccessScope,
        query: IProgressReportQuery,
    ): Promise<readonly IProgressProgramRecord[]> {
        if (query.clientId !== undefined) {
            return this.findEnrolledPrograms(
                query.clientId,
                query.programId,
                scope,
            );
        }

        if (scope.kind === "client") {
            return this.findEnrolledPrograms(
                scope.idClient,
                query.programId,
                scope,
            );
        }

        const rows = await this.prisma.trainingProgram.findMany({
            where: {
                ...(query.programId !== undefined
                    ? { idProgram: query.programId }
                    : {}),
                ...(scope.kind === "programs"
                    ? accessiblePrograms(scope)
                    : {}),
            },
            select: { idProgram: true, name: true },
            orderBy: { idProgram: "asc" },
        });
        return rows.map((row) => ({
            id: row.idProgram,
            name: row.name,
        }));
    }

    private async findEnrolledPrograms(
        clientId: number,
        programId: number | undefined,
        scope: SessionAccessScope,
    ): Promise<readonly IProgressProgramRecord[]> {
        const rows = await this.prisma.programEnrollment.findMany({
            where: {
                idClient: clientId,
                ...(programId !== undefined ? { idProgram: programId } : {}),
                ...(scope.kind === "programs"
                    ? { program: accessiblePrograms(scope) }
                    : {}),
            },
            select: {
                program: { select: { idProgram: true, name: true } },
            },
            orderBy: { idProgram: "asc" },
        });
        return rows.map((row) => ({
            id: row.program.idProgram,
            name: row.program.name,
        }));
    }
}
