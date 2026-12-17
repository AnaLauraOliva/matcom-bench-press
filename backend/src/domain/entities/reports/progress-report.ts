import type { SortDirection } from "../shared/sort.js";

// Datos del cliente cuyo progreso se consulta.
export interface IProgressClientInfo {
    readonly id: number;
    readonly name: string;
}

// Programa de entrenamiento al que pertenece la rutina de una sesión.
export interface IProgressProgram {
    readonly id: number;
    readonly name: string;
}

// Una sesión de entrenamiento ya ejecutada, tal como la usa el reporte.
export interface IProgressSession {
    readonly sessionId: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    // Una rutina puede pertenecer a más de un programa.
    readonly programs: readonly IProgressProgram[];
    readonly date: Date;
    readonly durationMinutes: number;
    readonly completionRate: number;
    readonly executedExercises: number;
    readonly completedExercises: number;
    readonly totalRoutineExercises: number;
}

// Métricas que resumen un conjunto de sesiones (todo el reporte o un grupo).
export interface IProgressMetrics {
    readonly sessions: number;
    readonly totalMinutes: number;
    readonly averageDurationMinutes: number;
    readonly averageCompletionRate: number;
    readonly completedExercises: number;
    readonly executedExercises: number;
    readonly totalRoutineExercises: number;
    readonly firstSessionDate: Date | null;
    readonly lastSessionDate: Date | null;
}

// Punto mensual para graficar la evolución del progreso.
export interface IProgressMonthPoint extends IProgressMetrics {
    readonly month: string;
}

// Desempeño agrupado por programa de entrenamiento.
export interface IProgressProgramPoint extends IProgressMetrics {
    readonly programId: number;
    readonly programName: string;
}

// Desempeño agrupado por rutina.
export interface IProgressRoutinePoint extends IProgressMetrics {
    readonly routineId: number;
    readonly routineName: string;
}

// Desempeño agrupado por cliente (útil para comparar clientes de un entrenador).
export interface IProgressClientPoint extends IProgressMetrics {
    readonly clientId: number;
    readonly clientName: string;
}

// Campos ordenables de la tabla de programas.
export const PROGRESS_PROGRAM_SORT_FIELDS = [
    "programId",
    "programName",
    "sessions",
    "totalMinutes",
    "averageDurationMinutes",
    "averageCompletionRate",
    "completedExercises",
    "executedExercises",
    "totalRoutineExercises",
    "firstSessionDate",
    "lastSessionDate",
] as const;
export type ProgressProgramSortField =
    (typeof PROGRESS_PROGRAM_SORT_FIELDS)[number];

// Campos ordenables de la tabla de rutinas.
export const PROGRESS_ROUTINE_SORT_FIELDS = [
    "routineId",
    "routineName",
    "sessions",
    "totalMinutes",
    "averageDurationMinutes",
    "averageCompletionRate",
    "completedExercises",
    "executedExercises",
    "totalRoutineExercises",
    "firstSessionDate",
    "lastSessionDate",
] as const;
export type ProgressRoutineSortField =
    (typeof PROGRESS_ROUTINE_SORT_FIELDS)[number];

// Campos ordenables de la tabla de clientes.
export const PROGRESS_CLIENT_SORT_FIELDS = [
    "clientId",
    "clientName",
    "sessions",
    "totalMinutes",
    "averageDurationMinutes",
    "averageCompletionRate",
    "completedExercises",
    "executedExercises",
    "totalRoutineExercises",
    "firstSessionDate",
    "lastSessionDate",
] as const;
export type ProgressClientSortField =
    (typeof PROGRESS_CLIENT_SORT_FIELDS)[number];

// Campos ordenables de la evolución mensual.
export const PROGRESS_MONTH_SORT_FIELDS = [
    "month",
    "sessions",
    "totalMinutes",
    "averageDurationMinutes",
    "averageCompletionRate",
    "completedExercises",
    "executedExercises",
    "totalRoutineExercises",
    "firstSessionDate",
    "lastSessionDate",
] as const;
export type ProgressMonthSortField =
    (typeof PROGRESS_MONTH_SORT_FIELDS)[number];

// Campos ordenables de la tabla de actividad reciente. `id` es el
// identificador de la sesión en la respuesta.
export const PROGRESS_SESSION_SORT_FIELDS = [
    "id",
    "clientId",
    "clientName",
    "routineId",
    "routineName",
    "date",
    "durationMinutes",
    "completionRate",
    "executedExercises",
    "completedExercises",
    "totalRoutineExercises",
] as const;
export type ProgressSessionSortField =
    (typeof PROGRESS_SESSION_SORT_FIELDS)[number];

// Cada tabla del reporte tiene su propio par de parámetros.
export interface IProgressReportSort {
    readonly programSortBy?: ProgressProgramSortField | undefined;
    readonly programSortOrder?: SortDirection | undefined;
    readonly routineSortBy?: ProgressRoutineSortField | undefined;
    readonly routineSortOrder?: SortDirection | undefined;
    readonly clientSortBy?: ProgressClientSortField | undefined;
    readonly clientSortOrder?: SortDirection | undefined;
    readonly monthSortBy?: ProgressMonthSortField | undefined;
    readonly monthSortOrder?: SortDirection | undefined;
    readonly sessionSortBy?: ProgressSessionSortField | undefined;
    readonly sessionSortOrder?: SortDirection | undefined;
}

// Reporte completo de progreso.
export interface IProgressReport {
    // null cuando un entrenador consulta todos sus clientes a la vez.
    readonly client: IProgressClientInfo | null;
    readonly summary: IProgressMetrics;
    readonly byProgram: readonly IProgressProgramPoint[];
    readonly byMonth: readonly IProgressMonthPoint[];
    readonly byRoutine: readonly IProgressRoutinePoint[];
    readonly byClient: readonly IProgressClientPoint[];
    // Sesiones más recientes para la tabla del reporte.
    readonly recentSessions: readonly IProgressSession[];
}
