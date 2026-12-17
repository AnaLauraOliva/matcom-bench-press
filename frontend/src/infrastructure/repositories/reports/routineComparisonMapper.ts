import type {
  ComparedRoutine,
  ComparisonCriterionCode,
  ComparisonCriterionResult,
  ComparisonCriterionStatus,
  ComparisonExerciseType,
  ComparisonIntensity,
  ComparisonProgram,
  ComparisonRoutinePercentage,
  RoutineComparison,
  RoutineComparisonMatrix,
} from '../../../domain/entities/RoutineComparison'

/** Respuesta de GET /routines/comparison tal como la entrega el backend. */
export type ApiRoutineComparison = RoutineComparison

function copyRoutine(routine: ComparedRoutine): ComparedRoutine {
  return {
    ...routine,
    programs: routine.programs.map((program: ComparisonProgram) => ({
      ...program,
    })),
    declaredParameters: { ...routine.declaredParameters },
    muscleGroupDistribution: routine.muscleGroupDistribution.map((item) => ({
      ...item,
    })),
    intensityDistribution: routine.intensityDistribution.map(
      (item: { intensity: ComparisonIntensity; exercises: number; percentage: number }) => ({
        ...item,
      }),
    ),
    typeProportions: routine.typeProportions.map(
      (item: {
        type: ComparisonExerciseType
        declaredPercentage: number
        exercisesOfType: number
      }) => ({ ...item }),
    ),
    criteria: routine.criteria.map(
      (item: {
        code: ComparisonCriterionCode
        name: string
        status: ComparisonCriterionStatus
        message: string
      }) => ({ ...item }),
    ),
    balance: { ...routine.balance },
  }
}

function copyMatrix(comparison: RoutineComparisonMatrix): RoutineComparisonMatrix {
  return {
    muscleGroups: comparison.muscleGroups.map((row) => ({
      ...row,
      percentages: row.percentages.map((item: ComparisonRoutinePercentage) => ({
        ...item,
      })),
    })),
    intensities: comparison.intensities.map((row) => ({
      ...row,
      percentages: row.percentages.map((item: ComparisonRoutinePercentage) => ({
        ...item,
      })),
    })),
    criteria: comparison.criteria.map((row) => ({
      ...row,
      results: row.results.map((item: ComparisonCriterionResult) => ({
        ...item,
      })),
    })),
    balanceRanking: comparison.balanceRanking.map((row) => ({ ...row })),
  }
}

/** Convierte la respuesta de la comparación en el modelo de dominio, sin compartir referencias. */
export function mapRoutineComparison(api: ApiRoutineComparison): RoutineComparison {
  return {
    routines: api.routines.map(copyRoutine),
    comparison: copyMatrix(api.comparison),
  }
}
