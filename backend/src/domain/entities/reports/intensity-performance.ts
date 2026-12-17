import type { ExerciseIntensity } from "../exercises/exercise.js";
import type { SortDirection } from "../shared/sort.js";

export interface IPerformanceProgram {
    readonly id: number;
    readonly name: string;
}

// Un ejercicio de la rutina de una sesión y si el cliennte lo completó
export interface IPerformanceExercise {
    readonly intensity: ExerciseIntensity;
    readonly completed: boolean;
}

export interface IPerformanceSession {
    readonly clientId: number;
    readonly clientName: string;
    // Programas a los que se atribuye la sesión (la rutina pertenece y el cliente está inscrito)
    readonly programIds: readonly number[];
    readonly exercises: readonly IPerformanceExercise[];
}

export interface IPerformanceFilters {
    readonly programId?: number | undefined;
    readonly dateFrom?: Date | undefined;
    readonly dateTo?: Date | undefined;
}

export type CorrelationStrength = "NULA" | "DEBIL" | "MODERADA" | "FUERTE";
export type CorrelationDirection = "POSITIVA" | "NEGATIVA" | "NINGUNA";

export interface ICorrelation {
    // Coeficiente de Pearson (-1 a 1). null si los datos no permiten calcularlo
    readonly coefficient: number | null;
    readonly strength: CorrelationStrength | null;
    readonly direction: CorrelationDirection | null;
    readonly dataPoints: number;
    readonly explanation: string;
}

export interface IIntensityRow {
    readonly intensity: ExerciseIntensity;
    // Valor numérico usado en la correlación: BAJA=1, MEDIA=2, ALTA=3
    readonly level: number;
    readonly clients: number;
    readonly plannedExercises: number;
    readonly completedExercises: number;
    // Promedio del % de cumplimiento de los clientes. null si nadie hizo ese nivel
    readonly averagePerformance: number | null;
}

// Un punto de la gráfica de dispersión: un cliente en un nivel de intensidad
export interface IPerformancePoint {
    readonly clientId: number;
    readonly clientName: string;
    readonly intensity: ExerciseIntensity;
    readonly level: number;
    readonly performance: number;
}

export interface IProgramIntensityPerformance {
    readonly programId: number;
    readonly programName: string;
    readonly sessions: number;
    readonly clients: number;
    readonly correlation: ICorrelation;
    readonly byIntensity: readonly IIntensityRow[];
    readonly points: readonly IPerformancePoint[];
}

// Campos ordenables de la tabla comparativa por programa.
export const INTENSITY_COMPARISON_SORT_FIELDS = [
    "programId",
    "programName",
    "coefficient",
    "strength",
    "clients",
    "sessions",
] as const;
export type IntensityComparisonSortField =
    (typeof INTENSITY_COMPARISON_SORT_FIELDS)[number];

// Campos ordenables de la tabla por intensidad de cada programa.
export const INTENSITY_LEVEL_SORT_FIELDS = [
    "intensity",
    "level",
    "clients",
    "plannedExercises",
    "completedExercises",
    "averagePerformance",
] as const;
export type IntensityLevelSortField =
    (typeof INTENSITY_LEVEL_SORT_FIELDS)[number];

export interface IIntensityPerformanceSort {
    readonly comparisonSortBy?: IntensityComparisonSortField | undefined;
    readonly comparisonSortOrder?: SortDirection | undefined;
    readonly intensitySortBy?: IntensityLevelSortField | undefined;
    readonly intensitySortOrder?: SortDirection | undefined;
}
