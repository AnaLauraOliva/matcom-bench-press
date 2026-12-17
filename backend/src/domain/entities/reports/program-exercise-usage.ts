import type { ExerciseIntensity } from "../exercises/exercise.js";
import type { SortDirection } from "../shared/sort.js";

export const MIN_TOP_EXERCISES_LIMIT = 1;
export const MAX_TOP_EXERCISES_LIMIT = 50;
export const DEFAULT_TOP_EXERCISES_LIMIT = 10;

export interface IUsageMuscleGroup {
    readonly id: number;
    readonly name: string;
}

// Un ejercicio y en cuántas rutinas finales del programa aparece
export interface IExerciseUsage {
    readonly exerciseId: number;
    readonly name: string;
    readonly intensity: ExerciseIntensity;
    readonly muscleGroups: readonly IUsageMuscleGroup[];
    readonly routinesCount: number;
}

// Datos crudos del programa: todos los ejercicios usados al menos una vez
export interface IProgramExerciseUsage {
    // Rutinas finales (aprobadas) del programa
    readonly totalFinalRoutines: number;
    readonly usages: readonly IExerciseUsage[];
}

export interface IExerciseUsageFilters {
    readonly intensity?: ExerciseIntensity;
    readonly muscleGroupId?: number;
    readonly limit: number;
}

// Una fila de ranking
export interface IExerciseUsageItem {
    readonly rank: number;
    readonly exerciseId: number;
    readonly name: string;
    readonly intensity: ExerciseIntensity;
    readonly muscleGroups: readonly IUsageMuscleGroup[];
    readonly routinesCount: number;
    // % de las rutinas finales del programa que incluyen el ejercicio
    readonly usagePercentage: number;
}

export interface IUsageByIntensity {
    readonly intensity: ExerciseIntensity;
    readonly distinctExercises: number;
    readonly totalUses: number;
    readonly exercises: readonly IExerciseUsageItem[];
}

export interface IUsageByMuscleGroup {
    readonly muscleGroupId: number;
    readonly name: string;
    readonly distinctExercises: number;
    readonly totalUses: number;
    readonly exercises: readonly IExerciseUsageItem[];
}

// Datos listos para graficar
export interface IExerciseUsageSummary {
    readonly totalFinalRoutines: number;
    readonly distinctExercises: number;
    readonly totalUses: number;
    readonly usageByIntensity: readonly {
        readonly intensity: ExerciseIntensity;
        readonly exercises: number;
        readonly uses: number;
        readonly percentage: number;
    }[];
    readonly usageByMuscleGroup: readonly {
        readonly muscleGroupId: number;
        readonly name: string;
        readonly exercises: number;
        readonly uses: number;
        readonly percentage: number;
    }[];
}

export interface IExerciseUsageAnalysis {
    readonly totalFinalRoutines: number;
    readonly exercises: readonly IExerciseUsageItem[];
    readonly byIntensity: readonly IUsageByIntensity[];
    readonly byMuscleGroup: readonly IUsageByMuscleGroup[];
    readonly summary: IExerciseUsageSummary;
}

// Campos ordenables de las filas de ejercicio (ranking general y por grupo).
export const EXERCISE_USAGE_SORT_FIELDS = [
    "exerciseId",
    "name",
    "intensity",
    "routinesCount",
    "usagePercentage",
] as const;
export type ExerciseUsageSortField =
    (typeof EXERCISE_USAGE_SORT_FIELDS)[number];

// Campos ordenables de la tabla por intensidad.
export const USAGE_INTENSITY_SORT_FIELDS = [
    "intensity",
    "distinctExercises",
    "totalUses",
] as const;
export type UsageIntensitySortField =
    (typeof USAGE_INTENSITY_SORT_FIELDS)[number];

// Campos ordenables de la tabla por grupo muscular.
export const USAGE_MUSCLE_GROUP_SORT_FIELDS = [
    "muscleGroupId",
    "name",
    "distinctExercises",
    "totalUses",
] as const;
export type UsageMuscleGroupSortField =
    (typeof USAGE_MUSCLE_GROUP_SORT_FIELDS)[number];

export interface IExerciseUsageSort {
    // Ranking general (`exercises`).
    readonly sortBy?: ExerciseUsageSortField | undefined;
    readonly sortOrder?: SortDirection | undefined;
    // Ejercicios dentro de cada intensidad o grupo muscular.
    readonly exerciseSortBy?: ExerciseUsageSortField | undefined;
    readonly exerciseSortOrder?: SortDirection | undefined;
    readonly intensitySortBy?: UsageIntensitySortField | undefined;
    readonly intensitySortOrder?: SortDirection | undefined;
    readonly muscleGroupSortBy?: UsageMuscleGroupSortField | undefined;
    readonly muscleGroupSortOrder?: SortDirection | undefined;
}
