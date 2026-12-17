/** Criterios de equilibrio evaluados por el backend al comparar rutinas. */
export type ComparisonCriterionCode =
  | 'EXERCISE_COUNT'
  | 'TYPE_PROPORTIONS'
  | 'MUSCLE_COVERAGE'
  | 'MUSCLE_BALANCE'
  | 'INTENSITY_BALANCE'

/** Estado de un criterio de equilibrio. */
export type ComparisonCriterionStatus = 'MET' | 'NOT_MET' | 'NOT_EVALUABLE'

/** Intensidad de los ejercicios de una rutina. */
export type ComparisonIntensity = 'Bajo' | 'Medio' | 'Alto'

/** Tipo de ejercicio tal como lo devuelve la comparación. */
export type ComparisonExerciseType = 'FUERZA' | 'CARDIO' | 'FLEXIBILIDAD'

/** Programa al que pertenece una rutina comparada. */
export type ComparisonProgram = {
  id: number
  name: string
}

/** Porcentaje de una rutina dentro de una fila de la matriz comparativa. */
export type ComparisonRoutinePercentage = {
  routineId: number
  percentage: number
}

/** Resultado de un criterio para una rutina concreta. */
export type ComparisonCriterionResult = {
  routineId: number
  status: ComparisonCriterionStatus
}

/** Rutina analizada con sus distribuciones, criterios y balance. */
export type ComparedRoutine = {
  id: number
  name: string
  programs: ComparisonProgram[]
  validationStatus: string | null
  declaredParameters: {
    exercisesNumber: number
    strength: number
    cardio: number
    flexibility: number
  }
  exerciseCount: number
  muscleGroupDistribution: {
    muscleGroupId: number
    name: string
    exercises: number
    percentage: number
  }[]
  intensityDistribution: {
    intensity: ComparisonIntensity
    exercises: number
    percentage: number
  }[]
  typeProportions: {
    type: ComparisonExerciseType
    declaredPercentage: number
    exercisesOfType: number
  }[]
  criteria: {
    code: ComparisonCriterionCode
    name: string
    status: ComparisonCriterionStatus
    message: string
  }[]
  balance: {
    criteriaMet: number
    criteriaEvaluated: number
    balanced: boolean
  }
}

/** Matrices lado a lado y ranking de balance entre las rutinas comparadas. */
export type RoutineComparisonMatrix = {
  muscleGroups: {
    muscleGroupId: number
    name: string
    percentages: ComparisonRoutinePercentage[]
  }[]
  intensities: {
    intensity: ComparisonIntensity
    percentages: ComparisonRoutinePercentage[]
  }[]
  criteria: {
    code: ComparisonCriterionCode
    name: string
    results: ComparisonCriterionResult[]
  }[]
  balanceRanking: {
    routineId: number
    criteriaMet: number
    criteriaEvaluated: number
    balanced: boolean
  }[]
}

/** Respuesta de GET /routines/comparison. */
export type RoutineComparison = {
  routines: ComparedRoutine[]
  comparison: RoutineComparisonMatrix
}

/** Opción de rutina de un programa para los selectores de comparación. */
export type ComparisonProgramRoutine = {
  id: number
  name: string
}

/** Contenido y nombre sugerido del PDF comparativo. */
export type RoutineComparisonPdf = {
  content: Blob
  fileName: string
}

/** Generación de rutinas de un programa, tal como la devuelve el API. */
export type ApiProgramRoutineSummary = {
  id: number
  name: string
  is_deleted?: boolean
}

/** Página de rutinas de GET /programs/:id/routines. */
export type ApiProgramRoutinesPage = {
  routines: ApiProgramRoutineSummary[]
  totalPages: number
}
