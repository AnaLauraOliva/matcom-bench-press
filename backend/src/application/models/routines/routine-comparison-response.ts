import type { IntensityLevel } from "../../../domain/entities/routines/intensity-level.js";
import type {
    BalanceCriterionCode,
    CriterionStatus,
    IRoutineBalanceAnalysis,
    IRoutineComparison,
} from "../../../domain/entities/routines/routine-comparison.js";
import type {
    IGenerationParameters,
    IRoutineSummary,
    RoutineValidationStatus,
} from "../../../domain/entities/routines/routine-summary.js";
import type { ExerciseTypeName } from "../../../domain/entities/exercises/exercise.js";

export interface IRoutineComparisonItemResponse {
    readonly id: number;
    readonly name: string;
    readonly programs: readonly { readonly id: number; readonly name: string }[];
    readonly validationStatus: RoutineValidationStatus;
    readonly declaredParameters: IGenerationParameters;
    readonly exerciseCount: number;
    readonly muscleGroupDistribution: readonly {
        readonly muscleGroupId: number;
        readonly name: string;
        readonly exercises: number;
        readonly percentage: number;
    }[];
    readonly intensityDistribution: readonly {
        readonly intensity: IntensityLevel;
        readonly exercises: number;
        readonly percentage: number;
    }[];
    readonly typeProportions: readonly {
        readonly type: ExerciseTypeName;
        readonly declaredPercentage: number;
        readonly exercisesOfType: number;
    }[];
    readonly criteria: readonly {
        readonly code: BalanceCriterionCode;
        readonly name: string;
        readonly status: CriterionStatus;
        readonly message: string;
    }[];
    readonly balance: {
        readonly criteriaMet: number;
        readonly criteriaEvaluated: number;
        readonly balanced: boolean;
    };
}

export interface IRoutineComparisonResponse {
    readonly routines: readonly IRoutineComparisonItemResponse[];
    readonly comparison: IRoutineComparison;
}

// Copia campo por campo: lo que no está aquí, no sale hacia el front.
export function toRoutineComparisonItemResponse(
    summary: IRoutineSummary,
    programs: readonly { readonly id: number; readonly name: string }[],
    analysis: IRoutineBalanceAnalysis,
): IRoutineComparisonItemResponse {
    return {
        id: summary.id,
        name: summary.name,
        programs: programs.map(({ id, name }) => ({ id, name })),
        validationStatus: summary.validation.status,
        declaredParameters: {
            exercisesNumber: summary.parameters.exercisesNumber,
            strength: summary.parameters.strength,
            cardio: summary.parameters.cardio,
            flexibility: summary.parameters.flexibility,
        },
        exerciseCount: analysis.exerciseCount,
        muscleGroupDistribution: analysis.muscleGroupDistribution.map((s) => ({
            muscleGroupId: s.muscleGroupId,
            name: s.name,
            exercises: s.exercises,
            percentage: s.percentage,
        })),
        intensityDistribution: analysis.intensityDistribution.map((s) => ({
            intensity: s.intensity,
            exercises: s.exercises,
            percentage: s.percentage,
        })),
        typeProportions: analysis.typeProportions.map((t) => ({
            type: t.type,
            declaredPercentage: t.declaredPercentage,
            exercisesOfType: t.exercisesOfType,
        })),
        criteria: analysis.criteria.map((c) => ({
            code: c.code,
            name: c.name,
            status: c.status,
            message: c.message,
        })),
        balance: {
            criteriaMet: analysis.criteriaMet,
            criteriaEvaluated: analysis.criteriaEvaluated,
            balanced: analysis.balanced,
        },
    };
}
