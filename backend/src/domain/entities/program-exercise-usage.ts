import type { ExerciseIntensity } from "./exercise.js";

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
