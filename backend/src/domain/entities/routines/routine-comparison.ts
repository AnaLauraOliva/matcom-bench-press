import type { ExerciseTypeName } from "../exercises/exercise.js";
import type { IntensityLevel } from "./intensity-level.js";

// Cuántas rutinas se pueden comparar a la vez
export const MIN_COMPARED_ROUTINES = 2;
export const MAX_COMPARED_ROUTINES = 5;

// Umbrales de los criterios de equilibrio. Están juntos aquí para ajustarlos fácilmente
export const BALANCE_THRESHOLDS = {
    // Ningún grupo muscular debe concentrar más de esta fracción de los ejercicios
    // (o 1 / nº de grupos, si es mayor: con 2 grupos, 50 % cada uno es lo normal)
    maxMuscleGroupShare: 0.5,
    // Los ejercicios de intensidad ALTA no deben superar esta fracción de la rutina
    maxHighIntensityShare: 0.7,
    // El criterio de intensidad solo se evalúa a partir de este nº de ejercicios
    minExercisesForIntensity: 3,
    // Margen para que las proporciones declaradas "sumen 1" (o 100) pese al redondeo
    proportionSumTolerance: 0.011,
} as const;

export type BalanceCriterionCode =
    | "EXERCISE_COUNT"
    | "TYPE_PROPORTIONS"
    | "MUSCLE_COVERAGE"
    | "MUSCLE_BALANCE"
    | "INTENSITY_BALANCE";

// NOT_EVALUABLE: faltan datos para decidirlo (p. ej. la rutina no tiene ejercicios)
export type CriterionStatus = "MET" | "NOT_MET" | "NOT_EVALUABLE";

export interface IBalanceCriterionResult {
    readonly code: BalanceCriterionCode;
    readonly name: string;
    readonly status: CriterionStatus;
    readonly message: string;
}

// Un programa al que pertenece la rutina, con los grupos musculares que cubre
export interface IComposedProgram {
    readonly id: number;
    readonly name: string;
    readonly muscleGroupIds: readonly number[];
}

// Qué contiene una rutina: sus programas y los ids de sus ejercicios
export interface IRoutineComposition {
    readonly routineId: number;
    readonly programs: readonly IComposedProgram[];
    readonly exerciseIds: readonly number[];
}

export interface IMuscleGroupShare {
    readonly muscleGroupId: number;
    readonly name: string;
    // Ejercicios de la rutina que trabajan este grupo
    readonly exercises: number;
    // Parte (%) de todas las asignaciones ejercicio-grupo; los grupos suman 100
    readonly percentage: number;
}

export interface IIntensityShare {
    readonly intensity: IntensityLevel;
    readonly exercises: number;
    readonly percentage: number; // sobre el total de ejercicios
}

export interface ITypeProportion {
    readonly type: ExerciseTypeName;
    // Lo que la rutina declara (strength / cardio / flexibility), en %
    readonly declaredPercentage: number;
    // Ejercicios de la rutina que son de ese tipo (uno puede ser de varios tipos)
    readonly exercisesOfType: number;
}

export interface IRoutineBalanceAnalysis {
    readonly exerciseCount: number;
    readonly muscleGroupDistribution: readonly IMuscleGroupShare[];
    readonly intensityDistribution: readonly IIntensityShare[];
    readonly typeProportions: readonly ITypeProportion[];
    readonly criteria: readonly IBalanceCriterionResult[];
    readonly criteriaMet: number;
    readonly criteriaEvaluated: number;
    // true si TODOS los criterios evaluables se cumplen (y hay al menos uno)
    readonly balanced: boolean;
}

export interface IRoutinePercentage {
    readonly routineId: number;
    readonly percentage: number;
}

// Lo que se compara entre rutinas: matrices listas para pintar una tabla
export interface IRoutineComparison {
    readonly muscleGroups: readonly {
        readonly muscleGroupId: number;
        readonly name: string;
        readonly percentages: readonly IRoutinePercentage[];
    }[];
    readonly intensities: readonly {
        readonly intensity: IntensityLevel;
        readonly percentages: readonly IRoutinePercentage[];
    }[];
    // Matriz criterio x rutina, para tablas comparativas o mapas de calor
    readonly criteria: readonly {
        readonly code: BalanceCriterionCode;
        readonly name: string;
        readonly results: readonly {
            readonly routineId: number;
            readonly status: CriterionStatus;
        }[];
    }[];
    // De más a menos criterios cumplidos
    readonly balanceRanking: readonly {
        readonly routineId: number;
        readonly criteriaMet: number;
        readonly criteriaEvaluated: number;
        readonly balanced: boolean;
    }[];
}
