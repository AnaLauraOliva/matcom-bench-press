import type { ExerciseIntensity } from "../exercises/exercise.js";

export interface IRoutinePerformanceProgram {
    readonly id: number;
    readonly name: string;
}

export interface IRoutinePerformanceExercise {
    readonly id: number;
    readonly name: string;
    readonly intensity: ExerciseIntensity;
}

export interface IRoutinePerformanceRoutine {
    readonly id: number;
    readonly name: string;
    readonly programs: readonly IRoutinePerformanceProgram[];
    readonly exercises: readonly IRoutinePerformanceExercise[];
}

export interface IRoutineSessionExercise {
    readonly exerciseId: number;
    readonly exerciseName: string;
    readonly intensity: ExerciseIntensity;
    readonly completed: boolean;
}

export interface IRoutinePerformanceSession {
    readonly sessionId: number;
    readonly routineId: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly exercises: readonly IRoutineSessionExercise[];
}

export type SortDirection = "asc" | "desc";

export const ROUTINE_PERFORMANCE_SORT_FIELDS = [
    "routineId",
    "routineName",
    "sessions",
    "clientCount",
    "exerciseCount",
    "plannedExercises",
    "completedExercises",
    "averageCompletionRate",
    "lowCompletionRate",
    "mediumCompletionRate",
    "highCompletionRate",
] as const;
export type RoutinePerformanceSortField =
    (typeof ROUTINE_PERFORMANCE_SORT_FIELDS)[number];

export const CLIENT_PERFORMANCE_SORT_FIELDS = [
    "clientId",
    "clientName",
    "sessions",
    "plannedExercises",
    "completedExercises",
    "averageCompletionRate",
    "differenceFromRoutineAverage",
    "lowCompletionRate",
    "mediumCompletionRate",
    "highCompletionRate",
] as const;
export type ClientPerformanceSortField =
    (typeof CLIENT_PERFORMANCE_SORT_FIELDS)[number];

export const INTENSITY_BREAKDOWN_SORT_FIELDS = [
    "level",
    "intensity",
    "routineExercises",
    "plannedExecutions",
    "completedExecutions",
    "completionRate",
] as const;
export type IntensityBreakdownSortField =
    (typeof INTENSITY_BREAKDOWN_SORT_FIELDS)[number];

export const EXERCISE_PERFORMANCE_SORT_FIELDS = [
    "exerciseId",
    "exerciseName",
    "plannedExecutions",
    "completedExecutions",
    "completionRate",
] as const;
export type ExercisePerformanceSortField =
    (typeof EXERCISE_PERFORMANCE_SORT_FIELDS)[number];

export interface IRoutinePerformanceSort {
    readonly sortBy?: RoutinePerformanceSortField | undefined;
    readonly sortOrder?: SortDirection | undefined;
    readonly clientSortBy?: ClientPerformanceSortField | undefined;
    readonly clientSortOrder?: SortDirection | undefined;
    readonly intensitySortBy?: IntensityBreakdownSortField | undefined;
    readonly intensitySortOrder?: SortDirection | undefined;
    readonly exerciseSortBy?: ExercisePerformanceSortField | undefined;
    readonly exerciseSortOrder?: SortDirection | undefined;
}

export interface IRoutinePerformanceFilters {
    readonly routineId?: number | undefined;
    readonly programId?: number | undefined;
    readonly clientId?: number | undefined;
    readonly dateFrom?: Date | undefined;
    readonly dateTo?: Date | undefined;
}

export type RoutineClientComparisonStatus = "POR_ENCIMA" | "IGUAL" | "POR_DEBAJO";

export interface IIntensityExercisePerformance {
    readonly exerciseId: number;
    readonly exerciseName: string;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
}

export interface IRoutineIntensityBreakdown {
    readonly intensity: ExerciseIntensity;
    readonly level: number;
    readonly routineExercises: number;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
    readonly exercises: readonly IIntensityExercisePerformance[];
}

export interface IIntensityCompletionSummary {
    readonly intensity: ExerciseIntensity;
    readonly level: number;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
}

export interface IRoutineClientPerformance {
    readonly clientId: number;
    readonly clientName: string;
    readonly sessions: number;
    readonly plannedExercises: number;
    readonly completedExercises: number;
    readonly averageCompletionRate: number;
    readonly differenceFromRoutineAverage: number;
    readonly status: RoutineClientComparisonStatus;
    readonly byIntensity: readonly IIntensityCompletionSummary[];
}

export interface IRoutinePerformanceItem {
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly IRoutinePerformanceProgram[];
    readonly sessions: number;
    readonly clientCount: number;
    readonly exerciseCount: number;
    readonly plannedExercises: number;
    readonly completedExercises: number;
    readonly averageCompletionRate: number | null;
    readonly byIntensity: readonly IRoutineIntensityBreakdown[];
    readonly clients: readonly IRoutineClientPerformance[];
}

export interface IRoutineComparisonRow {
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly IRoutinePerformanceProgram[];
    readonly sessions: number;
    readonly clientCount: number;
    readonly exerciseCount: number;
    readonly averageCompletionRate: number | null;
    readonly byIntensity: readonly {
        readonly intensity: ExerciseIntensity;
        readonly level: number;
        readonly completionRate: number | null;
    }[];
}

export interface IRoutinePerformanceSummary {
    readonly totalRoutines: number;
    readonly totalSessions: number;
    readonly totalClients: number;
    readonly averageCompletionRate: number | null;
    readonly byIntensity: readonly IIntensityCompletionSummary[];
}

export interface IRoutinePerformanceReport {
    readonly summary: IRoutinePerformanceSummary;
    readonly routines: readonly IRoutinePerformanceItem[];
    readonly comparison: readonly IRoutineComparisonRow[];
}
