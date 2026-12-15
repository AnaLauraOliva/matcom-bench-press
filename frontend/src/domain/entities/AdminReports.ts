/** Programa simple devuelto por los reportes. */
export type ReportProgram = {
  id: number
  name: string
}

/** Revisor (jefe de sala) que puede aparecer en el reporte de validaciones. */
export type ReportValidator = {
  id: number
  name: string
}

/** Filtros comunes de fecha y ordenación de los reportes. */
export type ReportFilters = {
  dateFrom?: string
  dateTo?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

/** Fila del reporte de rutinas generadas automáticamente (RF-22). */
export type GeneratedRoutineRow = {
  routineId: number
  routineName: string
  creatorId: number
  creatorName: string
  date: string
  parameters: {
    strength: number
    cardio: number
    flexibility: number
    exercisesNumber: number
  }
}

export type GeneratedRoutinesReport = {
  program: ReportProgram
  routines: GeneratedRoutineRow[]
  total: number
}

/** Ejercicio del ranking de un programa (RF-23). */
export type TopExerciseRow = {
  rank: number
  exerciseId: number
  name: string
  intensity: string
  muscleGroups: ReportProgram[]
  routinesCount: number
  usagePercentage: number
}

export type TopExercisesReport = {
  program: ReportProgram
  totalFinalRoutines: number
  exercises: TopExerciseRow[]
  byIntensity: {
    intensity: string
    exercises: TopExerciseRow[]
  }[]
  summary: {
    usageByIntensity?: {
      intensity: string
      uses: number
      percentage: number
    }[]
    usageByMuscleGroup?: {
      name: string
      uses: number
      percentage: number
    }[]
  }
}

/** Validación realizada por un revisor (RF-24). */
export type ValidationRow = {
  validationId: number
  routineId: number
  routineName: string
  programs: ReportProgram[]
  state: 'Aprobada' | 'Rechazada'
  validationDate: string
  observations: string
}

export type ValidationsReport = {
  validator: ReportValidator
  validations: ValidationRow[]
  total: number
  summary: {
    approved: number
    rejected: number
  }
}

/** Resultado de uno de los criterios de equilibrio (RF-26). */
export type BalanceCriterion = {
  code: string
  name: string
  status: 'MET' | 'NOT_MET' | 'NOT_EVALUABLE'
  message?: string
}

/** Rutina analizada en la comparación entre programas. */
export type ComparedRoutine = {
  id: number
  name: string
  programs: ReportProgram[]
  exerciseCount: number
  intensityDistribution: {
    intensity: string
    exercises: number
    percentage: number
  }[]
  muscleGroupDistribution: {
    muscleGroupId: number
    name: string
    exercises: number
    percentage: number
  }[]
  criteria: BalanceCriterion[]
  balance: {
    criteriaMet: number
    criteriaEvaluated: number
    balanced: boolean
  }
}

export type RoutineComparisonReport = {
  routines: ComparedRoutine[]
  comparison: {
    balanceRanking: {
      routineId: number
      criteriaMet: number
      criteriaEvaluated: number
      balanced: boolean
    }[]
  }
}

/** Desempeño de clientes en rutinas ejecutadas (RF-25). */
export type RoutinePerformanceReport = {
  summary: {
    totalRoutines: number
    totalSessions: number
    totalClients: number
    averageCompletionRate: number
    byIntensity: {
      intensity: string
      plannedExecutions: number
      completedExecutions: number
      completionRate: number | null
    }[]
  }
  routines: {
    routineId: number
    routineName: string
    programs: ReportProgram[]
    sessions: number
    clientCount: number
    averageCompletionRate: number
  }[]
  comparison: {
    routineId: number
    routineName: string
    sessions: number
    averageCompletionRate: number
  }[]
}

/** Correlación entre intensidad y desempeño por programa (RF-27). */
export type IntensityPerformanceReport = {
  programs: {
    programId: number
    programName: string
    sessions: number
    clients: number
    correlation: {
      coefficient: number | null
      strength: string
      direction: string
    }
    byIntensity: {
      intensity: string
      level: number
      averagePerformance: number
      plannedExercises: number
      completedExercises: number
    }[]
  }[]
  comparison: {
    programId: number
    programName: string
    coefficient: number | null
  }[]
}

/** Ejercicio abandonado por los clientes (RF-28). */
export type AbandonedExercise = {
  rank: number
  exerciseId: number
  name: string
  creator: ReportValidator
  programs: ReportProgram[]
  assignedClients: number
  abandonedClients: number
  abandonmentRate: number
}

export type ExerciseAbandonmentReport = {
  period: { months: number; cutoffDate: string }
  summary: {
    exercisesAnalyzed: number
    abandonmentRate: number
  }
  exercises: AbandonedExercise[]
}

/** Cliente con ajuste de rutina frente a la media de su sede (RF-29). */
export type AdjustmentPerformanceRow = {
  clientId: number
  clientName: string
  locationName: string
  programName: string
  adjustmentRequests: number
  clientAverage: number
  locationAverage: number
  difference: number
  status: string
}

export type AdjustmentPerformanceReport = {
  rows: AdjustmentPerformanceRow[]
  summary: {
    total: number
    above: number
    equal: number
    below: number
    noData: number
  }
}

/** Unión de los reportes que puede mostrar el panel. */
export type AdminReport =
  | GeneratedRoutinesReport
  | TopExercisesReport
  | ValidationsReport
  | RoutinePerformanceReport
  | RoutineComparisonReport
  | IntensityPerformanceReport
  | ExerciseAbandonmentReport
  | AdjustmentPerformanceReport
