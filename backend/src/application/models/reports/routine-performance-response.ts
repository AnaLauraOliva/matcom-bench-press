import type { ExerciseIntensity } from "../../../domain/entities/exercises/exercise.js";
import type {
    IIntensityCompletionSummary,
    IRoutineClientPerformance,
    IRoutineComparisonRow,
    IRoutineIntensityBreakdown,
    IRoutinePerformanceItem,
    IRoutinePerformanceProgram,
    IRoutinePerformanceReport,
    RoutineClientComparisonStatus,
} from "../../../domain/entities/reports/routine-performance.js";

export interface IRoutinePerformanceProgramResponse {
    readonly id: number;
    readonly name: string;
}

export interface IIntensityExercisePerformanceResponse {
    readonly exerciseId: number;
    readonly exerciseName: string;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
}

export interface IRoutineIntensityBreakdownResponse {
    readonly intensity: ExerciseIntensity;
    readonly level: number;
    readonly routineExercises: number;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
    readonly exercises: readonly IIntensityExercisePerformanceResponse[];
}

export interface IIntensityCompletionSummaryResponse {
    readonly intensity: ExerciseIntensity;
    readonly level: number;
    readonly plannedExecutions: number;
    readonly completedExecutions: number;
    readonly completionRate: number | null;
}

export interface IRoutineClientPerformanceResponse {
    readonly clientId: number;
    readonly clientName: string;
    readonly sessions: number;
    readonly plannedExercises: number;
    readonly completedExercises: number;
    readonly averageCompletionRate: number;
    readonly differenceFromRoutineAverage: number;
    readonly status: RoutineClientComparisonStatus;
    readonly byIntensity: readonly IIntensityCompletionSummaryResponse[];
}

export interface IRoutinePerformanceItemResponse {
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly IRoutinePerformanceProgramResponse[];
    readonly sessions: number;
    readonly clientCount: number;
    readonly exerciseCount: number;
    readonly plannedExercises: number;
    readonly completedExercises: number;
    readonly averageCompletionRate: number | null;
    readonly byIntensity: readonly IRoutineIntensityBreakdownResponse[];
    readonly clients: readonly IRoutineClientPerformanceResponse[];
}

export interface IRoutineComparisonRowResponse {
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly IRoutinePerformanceProgramResponse[];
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

export interface IRoutinePerformanceResponse {
    readonly summary: {
        readonly totalRoutines: number;
        readonly totalSessions: number;
        readonly totalClients: number;
        readonly averageCompletionRate: number | null;
        readonly byIntensity: readonly IIntensityCompletionSummaryResponse[];
    };
    readonly routines: readonly IRoutinePerformanceItemResponse[];
    readonly comparison: readonly IRoutineComparisonRowResponse[];
}

function toProgram(program: IRoutinePerformanceProgram): IRoutinePerformanceProgramResponse {
    return {
        id: program.id,
        name: program.name,
    };
}

function toIntensitySummary(
    item: IIntensityCompletionSummary,
): IIntensityCompletionSummaryResponse {
    return {
        intensity: item.intensity,
        level: item.level,
        plannedExecutions: item.plannedExecutions,
        completedExecutions: item.completedExecutions,
        completionRate: item.completionRate,
    };
}

function toIntensityBreakdown(
    item: IRoutineIntensityBreakdown,
): IRoutineIntensityBreakdownResponse {
    return {
        intensity: item.intensity,
        level: item.level,
        routineExercises: item.routineExercises,
        plannedExecutions: item.plannedExecutions,
        completedExecutions: item.completedExecutions,
        completionRate: item.completionRate,
        exercises: item.exercises.map((exercise) => ({
            exerciseId: exercise.exerciseId,
            exerciseName: exercise.exerciseName,
            plannedExecutions: exercise.plannedExecutions,
            completedExecutions: exercise.completedExecutions,
            completionRate: exercise.completionRate,
        })),
    };
}

function toClientPerformance(
    client: IRoutineClientPerformance,
): IRoutineClientPerformanceResponse {
    return {
        clientId: client.clientId,
        clientName: client.clientName,
        sessions: client.sessions,
        plannedExercises: client.plannedExercises,
        completedExercises: client.completedExercises,
        averageCompletionRate: client.averageCompletionRate,
        differenceFromRoutineAverage: client.differenceFromRoutineAverage,
        status: client.status,
        byIntensity: client.byIntensity.map(toIntensitySummary),
    };
}

function toRoutineItem(item: IRoutinePerformanceItem): IRoutinePerformanceItemResponse {
    return {
        routineId: item.routineId,
        routineName: item.routineName,
        programs: item.programs.map(toProgram),
        sessions: item.sessions,
        clientCount: item.clientCount,
        exerciseCount: item.exerciseCount,
        plannedExercises: item.plannedExercises,
        completedExercises: item.completedExercises,
        averageCompletionRate: item.averageCompletionRate,
        byIntensity: item.byIntensity.map(toIntensityBreakdown),
        clients: item.clients.map(toClientPerformance),
    };
}

function toComparisonRow(row: IRoutineComparisonRow): IRoutineComparisonRowResponse {
    return {
        routineId: row.routineId,
        routineName: row.routineName,
        programs: row.programs.map(toProgram),
        sessions: row.sessions,
        clientCount: row.clientCount,
        exerciseCount: row.exerciseCount,
        averageCompletionRate: row.averageCompletionRate,
        byIntensity: row.byIntensity.map((intensity) => ({
            intensity: intensity.intensity,
            level: intensity.level,
            completionRate: intensity.completionRate,
        })),
    };
}

// Copia campo por campo: lo que no está aquí, no sale hacia el front.
export function toRoutinePerformanceResponse(
    report: IRoutinePerformanceReport,
): IRoutinePerformanceResponse {
    return {
        summary: {
            totalRoutines: report.summary.totalRoutines,
            totalSessions: report.summary.totalSessions,
            totalClients: report.summary.totalClients,
            averageCompletionRate: report.summary.averageCompletionRate,
            byIntensity: report.summary.byIntensity.map(toIntensitySummary),
        },
        routines: report.routines.map(toRoutineItem),
        comparison: report.comparison.map(toComparisonRow),
    };
}
