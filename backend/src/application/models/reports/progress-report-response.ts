import type {
    IProgressClientInfo,
    IProgressClientPoint,
    IProgressMetrics,
    IProgressMonthPoint,
    IProgressProgramPoint,
    IProgressReport,
    IProgressRoutinePoint,
    IProgressSession,
} from "../../../domain/entities/reports/progress-report.js";

/** Métricas comunes a todo el reporte o a un grupo de sesiones. */
export type IProgressMetricsResponse = IProgressMetrics;

export interface IProgressProgramPointResponse extends IProgressMetrics {
    readonly programId: number;
    readonly programName: string;
}

export interface IProgressMonthPointResponse extends IProgressMetrics {
    readonly month: string;
}

export interface IProgressRoutinePointResponse extends IProgressMetrics {
    readonly routineId: number;
    readonly routineName: string;
}

export interface IProgressClientPointResponse extends IProgressMetrics {
    readonly clientId: number;
    readonly clientName: string;
}

/** Sesión individual incluida en la tabla de actividad reciente. */
export interface IProgressSessionResponse {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    readonly date: Date;
    readonly durationMinutes: number;
    readonly completionRate: number;
    readonly executedExercises: number;
    readonly completedExercises: number;
    readonly totalRoutineExercises: number;
}

/** Reporte de progreso listo para tablas y gráficos. */
export interface IProgressReportResponse {
    readonly client: IProgressClientInfo | null;
    readonly summary: IProgressMetricsResponse;
    readonly byProgram: readonly IProgressProgramPointResponse[];
    readonly byMonth: readonly IProgressMonthPointResponse[];
    readonly byRoutine: readonly IProgressRoutinePointResponse[];
    readonly byClient: readonly IProgressClientPointResponse[];
    readonly recentSessions: readonly IProgressSessionResponse[];
}

function toMetrics(metrics: IProgressMetrics): IProgressMetricsResponse {
    return {
        sessions: metrics.sessions,
        totalMinutes: metrics.totalMinutes,
        averageDurationMinutes: metrics.averageDurationMinutes,
        averageCompletionRate: metrics.averageCompletionRate,
        completedExercises: metrics.completedExercises,
        executedExercises: metrics.executedExercises,
        totalRoutineExercises: metrics.totalRoutineExercises,
        firstSessionDate: metrics.firstSessionDate,
        lastSessionDate: metrics.lastSessionDate,
    };
}

function toProgramPoint(
    point: IProgressProgramPoint,
): IProgressProgramPointResponse {
    return {
        programId: point.programId,
        programName: point.programName,
        ...toMetrics(point),
    };
}

function toMonthPoint(
    point: IProgressMonthPoint,
): IProgressMonthPointResponse {
    return { month: point.month, ...toMetrics(point) };
}

function toRoutinePoint(
    point: IProgressRoutinePoint,
): IProgressRoutinePointResponse {
    return {
        routineId: point.routineId,
        routineName: point.routineName,
        ...toMetrics(point),
    };
}

function toClientPoint(
    point: IProgressClientPoint,
): IProgressClientPointResponse {
    return {
        clientId: point.clientId,
        clientName: point.clientName,
        ...toMetrics(point),
    };
}

function toSession(session: IProgressSession): IProgressSessionResponse {
    return {
        id: session.sessionId,
        clientId: session.clientId,
        clientName: session.clientName,
        routineId: session.routineId,
        routineName: session.routineName,
        date: session.date,
        durationMinutes: session.durationMinutes,
        completionRate: session.completionRate,
        executedExercises: session.executedExercises,
        completedExercises: session.completedExercises,
        totalRoutineExercises: session.totalRoutineExercises,
    };
}

/** Mapea el reporte de dominio a su DTO de salida. */
export function toProgressReportResponse(
    report: IProgressReport,
): IProgressReportResponse {
    return {
        client: report.client,
        summary: toMetrics(report.summary),
        byProgram: report.byProgram.map(toProgramPoint),
        byMonth: report.byMonth.map(toMonthPoint),
        byRoutine: report.byRoutine.map(toRoutinePoint),
        byClient: report.byClient.map(toClientPoint),
        recentSessions: report.recentSessions.map(toSession),
    };
}
