import type {
    IProgressClientInfo,
    IProgressClientPoint,
    IProgressMetrics,
    IProgressMonthPoint,
    IProgressProgram,
    IProgressProgramPoint,
    IProgressReport,
    IProgressReportSort,
    IProgressRoutinePoint,
    IProgressSession,
    ProgressClientSortField,
    ProgressMonthSortField,
    ProgressProgramSortField,
    ProgressRoutineSortField,
    ProgressSessionSortField,
} from "../../entities/reports/progress-report.js";
import type { SortDirection } from "../../entities/shared/sort.js";
import {
    compareDates,
    compareNullableDates,
    compareNullableNumbers,
    compareNumbers,
    compareStrings,
    resolveDirection,
} from "../shared/sorting.js";

// Ids, nombres y etiquetas se ordenan ascendente por defecto; el resto
// (métricas y fechas) descendente.
const ASCENDING_BY_DEFAULT = new Set<string>([
    "programId",
    "programName",
    "routineId",
    "routineName",
    "clientId",
    "clientName",
    "id",
    "month",
]);

function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

function newestFirst(a: IProgressSession, b: IProgressSession): number {
    return (
        b.date.getTime() - a.date.getTime() || b.sessionId - a.sessionId
    );
}

function oldestFirst(a: IProgressSession, b: IProgressSession): number {
    return (
        a.date.getTime() - b.date.getTime() || a.sessionId - b.sessionId
    );
}

// Calcula las métricas comunes de cualquier conjunto de sesiones.
export function buildProgressMetrics(
    sessions: readonly IProgressSession[],
): IProgressMetrics {
    if (sessions.length === 0) {
        return {
            sessions: 0,
            totalMinutes: 0,
            averageDurationMinutes: 0,
            averageCompletionRate: 0,
            completedExercises: 0,
            executedExercises: 0,
            totalRoutineExercises: 0,
            firstSessionDate: null,
            lastSessionDate: null,
        };
    }

    const ordered = [...sessions].sort(oldestFirst);
    let totalMinutes = 0;
    let completionRateSum = 0;
    let completedExercises = 0;
    let executedExercises = 0;
    let totalRoutineExercises = 0;

    for (const session of ordered) {
        totalMinutes += session.durationMinutes;
        completionRateSum += session.completionRate;
        completedExercises += session.completedExercises;
        executedExercises += session.executedExercises;
        totalRoutineExercises += session.totalRoutineExercises;
    }

    const first = ordered[0]!;
    const last = ordered[ordered.length - 1]!;
    return {
        sessions: ordered.length,
        totalMinutes,
        averageDurationMinutes: round2(totalMinutes / ordered.length),
        averageCompletionRate: round2(
            completionRateSum / ordered.length,
        ),
        completedExercises,
        executedExercises,
        totalRoutineExercises,
        firstSessionDate: first.date,
        lastSessionDate: last.date,
    };
}

function buildMonthPoints(
    sessions: readonly IProgressSession[],
): IProgressMonthPoint[] {
    const byMonth = new Map<string, IProgressSession[]>();
    for (const session of sessions) {
        const month = session.date.toISOString().slice(0, 7);
        const bucket = byMonth.get(month) ?? [];
        bucket.push(session);
        byMonth.set(month, bucket);
    }

    return [...byMonth.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, bucket]) => ({
            month,
            ...buildProgressMetrics(bucket),
        }));
}

function buildProgramPoints(
    sessions: readonly IProgressSession[],
    receivedPrograms: readonly IProgressProgram[],
    programId?: number,
): IProgressProgramPoint[] {
    const byProgram = new Map<
        number,
        { readonly programName: string; readonly sessions: IProgressSession[] }
    >();

    // Se parte de los programas recibidos para que aparezcan aunque no tengan
    // sesiones registradas.
    for (const program of receivedPrograms) {
        if (programId !== undefined && program.id !== programId) continue;
        byProgram.set(program.id, {
            programName: program.name,
            sessions: [],
        });
    }

    for (const session of sessions) {
        const seen = new Set<number>();
        for (const program of session.programs) {
            // Si se filtró por un programa, no se muestran los demás programas
            // a los que también pertenece la rutina de la sesión.
            if (programId !== undefined && program.id !== programId) continue;
            // Solo se atribuye progreso a programas que forman parte del
            // conjunto permitido/recibido para este reporte. Así un entrenador
            // no ve programas donde no tiene permiso, aunque la rutina
            // pertenezca a ellos.
            const bucket = byProgram.get(program.id);
            if (bucket === undefined) continue;
            // Evita duplicar una sesión si la relación viniera repetida.
            if (seen.has(program.id)) continue;
            seen.add(program.id);
            bucket.sessions.push(session);
        }
    }

    return [...byProgram.entries()]
        .map(([programIdValue, bucket]) => ({
            programId: programIdValue,
            programName: bucket.programName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => {
            const lastA = a.lastSessionDate?.getTime() ?? 0;
            const lastB = b.lastSessionDate?.getTime() ?? 0;
            return lastB - lastA || a.programName.localeCompare(b.programName);
        });
}

function buildRoutinePoints(
    sessions: readonly IProgressSession[],
): IProgressRoutinePoint[] {
    const byRoutine = new Map<
        number,
        { readonly routineName: string; readonly sessions: IProgressSession[] }
    >();
    for (const session of sessions) {
        const bucket = byRoutine.get(session.routineId) ?? {
            routineName: session.routineName,
            sessions: [],
        };
        bucket.sessions.push(session);
        byRoutine.set(session.routineId, bucket);
    }

    return [...byRoutine.entries()]
        .map(([routineId, bucket]) => ({
            routineId,
            routineName: bucket.routineName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => {
            const lastA = a.lastSessionDate?.getTime() ?? 0;
            const lastB = b.lastSessionDate?.getTime() ?? 0;
            return lastB - lastA || a.routineName.localeCompare(b.routineName);
        });
}

function buildClientPoints(
    sessions: readonly IProgressSession[],
): IProgressClientPoint[] {
    const byClient = new Map<
        number,
        { readonly clientName: string; readonly sessions: IProgressSession[] }
    >();
    for (const session of sessions) {
        const bucket = byClient.get(session.clientId) ?? {
            clientName: session.clientName,
            sessions: [],
        };
        bucket.sessions.push(session);
        byClient.set(session.clientId, bucket);
    }

    return [...byClient.entries()]
        .map(([clientId, bucket]) => ({
            clientId,
            clientName: bucket.clientName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => a.clientName.localeCompare(b.clientName));
}

function compareMetricsField(
    field: string,
    a: IProgressMetrics,
    b: IProgressMetrics,
    direction: SortDirection,
): number | null {
    switch (field) {
        case "sessions":
            return compareNumbers(a.sessions, b.sessions, direction);
        case "totalMinutes":
            return compareNumbers(a.totalMinutes, b.totalMinutes, direction);
        case "averageDurationMinutes":
            return compareNumbers(
                a.averageDurationMinutes,
                b.averageDurationMinutes,
                direction,
            );
        case "averageCompletionRate":
            return compareNumbers(
                a.averageCompletionRate,
                b.averageCompletionRate,
                direction,
            );
        case "completedExercises":
            return compareNumbers(
                a.completedExercises,
                b.completedExercises,
                direction,
            );
        case "executedExercises":
            return compareNumbers(
                a.executedExercises,
                b.executedExercises,
                direction,
            );
        case "totalRoutineExercises":
            return compareNumbers(
                a.totalRoutineExercises,
                b.totalRoutineExercises,
                direction,
            );
        case "firstSessionDate":
            return compareNullableDates(
                a.firstSessionDate,
                b.firstSessionDate,
                direction,
            );
        case "lastSessionDate":
            return compareNullableDates(
                a.lastSessionDate,
                b.lastSessionDate,
                direction,
            );
        default:
            return null;
    }
}

function compareProgramField(
    field: ProgressProgramSortField,
    a: IProgressProgramPoint,
    b: IProgressProgramPoint,
    direction: SortDirection,
): number {
    if (field === "programId")
        return compareNumbers(a.programId, b.programId, direction);
    if (field === "programName")
        return compareStrings(a.programName, b.programName, direction);
    return compareMetricsField(field, a, b, direction) ?? 0;
}

function compareRoutineField(
    field: ProgressRoutineSortField,
    a: IProgressRoutinePoint,
    b: IProgressRoutinePoint,
    direction: SortDirection,
): number {
    if (field === "routineId")
        return compareNumbers(a.routineId, b.routineId, direction);
    if (field === "routineName")
        return compareStrings(a.routineName, b.routineName, direction);
    return compareMetricsField(field, a, b, direction) ?? 0;
}

function compareClientField(
    field: ProgressClientSortField,
    a: IProgressClientPoint,
    b: IProgressClientPoint,
    direction: SortDirection,
): number {
    if (field === "clientId")
        return compareNumbers(a.clientId, b.clientId, direction);
    if (field === "clientName")
        return compareStrings(a.clientName, b.clientName, direction);
    return compareMetricsField(field, a, b, direction) ?? 0;
}

function compareMonthField(
    field: ProgressMonthSortField,
    a: IProgressMonthPoint,
    b: IProgressMonthPoint,
    direction: SortDirection,
): number {
    if (field === "month")
        return compareStrings(a.month, b.month, direction);
    return compareMetricsField(field, a, b, direction) ?? 0;
}

function compareSessionField(
    field: ProgressSessionSortField,
    a: IProgressSession,
    b: IProgressSession,
    direction: SortDirection,
): number {
    switch (field) {
        case "id":
            return compareNumbers(a.sessionId, b.sessionId, direction);
        case "clientId":
            return compareNumbers(a.clientId, b.clientId, direction);
        case "clientName":
            return compareStrings(a.clientName, b.clientName, direction);
        case "routineId":
            return compareNumbers(a.routineId, b.routineId, direction);
        case "routineName":
            return compareStrings(a.routineName, b.routineName, direction);
        case "date":
            return compareDates(a.date, b.date, direction);
        case "durationMinutes":
            return compareNumbers(
                a.durationMinutes,
                b.durationMinutes,
                direction,
            );
        case "completionRate":
            return compareNumbers(
                a.completionRate,
                b.completionRate,
                direction,
            );
        case "executedExercises":
            return compareNumbers(
                a.executedExercises,
                b.executedExercises,
                direction,
            );
        case "completedExercises":
            return compareNumbers(
                a.completedExercises,
                b.completedExercises,
                direction,
            );
        case "totalRoutineExercises":
            return compareNumbers(
                a.totalRoutineExercises,
                b.totalRoutineExercises,
                direction,
            );
        default:
            return 0;
    }
}

function sortProgramPoints(
    points: readonly IProgressProgramPoint[],
    sort: IProgressReportSort,
): IProgressProgramPoint[] {
    const field = sort.programSortBy;
    if (field === undefined) return [...points];
    const direction = resolveDirection(
        sort.programSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...points].sort(
        (a, b) =>
            compareProgramField(field, a, b, direction) ||
            a.programName.localeCompare(b.programName, "es", {
                sensitivity: "base",
            }) ||
            a.programId - b.programId,
    );
}

function sortRoutinePoints(
    points: readonly IProgressRoutinePoint[],
    sort: IProgressReportSort,
): IProgressRoutinePoint[] {
    const field = sort.routineSortBy;
    if (field === undefined) return [...points];
    const direction = resolveDirection(
        sort.routineSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...points].sort(
        (a, b) =>
            compareRoutineField(field, a, b, direction) ||
            a.routineName.localeCompare(b.routineName, "es", {
                sensitivity: "base",
            }) ||
            a.routineId - b.routineId,
    );
}

function sortClientPoints(
    points: readonly IProgressClientPoint[],
    sort: IProgressReportSort,
): IProgressClientPoint[] {
    const field = sort.clientSortBy;
    if (field === undefined) return [...points];
    const direction = resolveDirection(
        sort.clientSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...points].sort(
        (a, b) =>
            compareClientField(field, a, b, direction) ||
            a.clientName.localeCompare(b.clientName, "es", {
                sensitivity: "base",
            }) ||
            a.clientId - b.clientId,
    );
}

function sortMonthPoints(
    points: readonly IProgressMonthPoint[],
    sort: IProgressReportSort,
): IProgressMonthPoint[] {
    const field = sort.monthSortBy;
    if (field === undefined) return [...points];
    const direction = resolveDirection(
        sort.monthSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...points].sort(
        (a, b) =>
            compareMonthField(field, a, b, direction) ||
            a.month.localeCompare(b.month),
    );
}

function sortSessionPoints(
    sessions: readonly IProgressSession[],
    sort: IProgressReportSort,
): IProgressSession[] {
    const field = sort.sessionSortBy;
    if (field === undefined) return [...sessions];
    const direction = resolveDirection(
        sort.sessionSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...sessions].sort(
        (a, b) => compareSessionField(field, a, b, direction) || newestFirst(a, b),
    );
}

// Agrega las sesiones en el reporte que consume el frontend.
export function buildProgressReport(
    sessions: readonly IProgressSession[],
    client: IProgressClientInfo | null,
    recentLimit: number,
    receivedPrograms: readonly IProgressProgram[] = [],
    programId?: number,
    sort: IProgressReportSort = {},
): IProgressReport {
    return {
        client,
        summary: buildProgressMetrics(sessions),
        byProgram: sortProgramPoints(
            buildProgramPoints(sessions, receivedPrograms, programId),
            sort,
        ),
        byMonth: sortMonthPoints(buildMonthPoints(sessions), sort),
        byRoutine: sortRoutinePoints(buildRoutinePoints(sessions), sort),
        byClient: sortClientPoints(buildClientPoints(sessions), sort),
        // Primero se eligen las más recientes y después se ordena la selección.
        recentSessions: sortSessionPoints(
            [...sessions].sort(newestFirst).slice(0, recentLimit),
            sort,
        ),
    };
}
