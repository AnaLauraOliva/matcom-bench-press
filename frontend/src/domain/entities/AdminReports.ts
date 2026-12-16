/** Programa simple devuelto por la mayoría de los reportes. */
export type ReportProgram = {
  id: number
  name: string
}

/** Programa resumido devuelto por el top de ejercicios (RF-23). */
export type TopExercisesProgram = {
  programId: number
  name: string
  description: string
  objective: string
  active: boolean
  routineCount: number
  enrolledClientsCount: number
  attends: boolean
}

/** Revisor (jefe de sala) que puede aparecer en el reporte de validaciones. */
export type ReportValidator = {
  id: number
  name: string | null
}

/** Filtros comunes de fecha y ordenación de los reportes. */
export type ReportFilters = {
  dateFrom?: string
  dateTo?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

/** Métricas comunes de progreso general o agrupado (`GET /api/report/progress`). */
export type ProgressMetrics = {
  sessions: number
  totalMinutes: number
  averageDurationMinutes: number
  averageCompletionRate: number
  completedExercises: number
  executedExercises: number
  totalRoutineExercises: number
  firstSessionDate: string | null
  lastSessionDate: string | null
}

/** Reporte global de progreso para el administrador (`GET /api/report/progress`). */
export type AdminProgressReport = {
  client: { id: number; name: string } | null
  summary: ProgressMetrics
  byProgram: (ProgressMetrics & {
    programId: number
    programName: string
  })[]
  byMonth: (ProgressMetrics & {
    month: string
  })[]
  byRoutine: (ProgressMetrics & {
    routineId: number
    routineName: string
  })[]
  byClient: (ProgressMetrics & {
    clientId: number
    clientName: string
  })[]
  recentSessions: {
    id: number
    clientId: number
    clientName: string
    routineId: number
    routineName: string
    date: string
    durationMinutes: number
    completionRate: number
    executedExercises: number
    completedExercises: number
    totalRoutineExercises: number
  }[]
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
  program: TopExercisesProgram
  totalFinalRoutines: number
  exercises: TopExerciseRow[]
  byIntensity: {
    intensity: string
    distinctExercises: number
    totalUses: number
    exercises: TopExerciseRow[]
  }[]
  byMuscleGroup: {
    muscleGroupId: number
    name: string
    distinctExercises: number
    totalUses: number
    exercises: TopExerciseRow[]
  }[]
  summary: {
    totalFinalRoutines: number
    distinctExercises: number
    totalUses: number
    usageByIntensity: {
      intensity: string
      exercises: number
      uses: number
      percentage: number
    }[]
    usageByMuscleGroup: {
      muscleGroupId: number
      name: string
      exercises: number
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
    total: number
    approved: number
    rejected: number
    byMonth: {
      month: string
      approved: number
      rejected: number
    }[]
  }
}

/** Resultado de uno de los criterios de equilibrio (RF-26). */
export type BalanceCriterion = {
  code: string
  name: string
  status: 'MET' | 'NOT_MET' | 'NOT_EVALUABLE'
  message: string
}

/** Rutina analizada en la comparación entre programas. */
export type ComparedRoutine = {
  id: number
  name: string
  programs: ReportProgram[]
  validationStatus: string
  declaredParameters: {
    exercisesNumber: number
    strength: number
    cardio: number
    flexibility: number
  }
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
    averageCompletionRate: number | null
    byIntensity: {
      intensity: string
      level: number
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
    exerciseCount: number
    plannedExercises: number
    completedExercises: number
    averageCompletionRate: number | null
  }[]
  comparison: {
    routineId: number
    routineName: string
    programs: ReportProgram[]
    sessions: number
    clientCount: number
    exerciseCount: number
    averageCompletionRate: number | null
    byIntensity: {
      intensity: string
      level: number
      completionRate: number | null
    }[]
  }[]
}

export type CorrelationStrength = 'NULA' | 'DEBIL' | 'MODERADA' | 'FUERTE'
export type CorrelationDirection = 'POSITIVA' | 'NEGATIVA' | 'NINGUNA'

/** Correlación entre intensidad y desempeño por programa (RF-27). */
export type IntensityPerformanceReport = {
  programs: {
    programId: number
    programName: string
    sessions: number
    clients: number
    correlation: {
      coefficient: number | null
      strength: CorrelationStrength | null
      direction: CorrelationDirection | null
      dataPoints: number
      explanation: string
    }
    byIntensity: {
      intensity: string
      level: number
      clients: number
      plannedExercises: number
      completedExercises: number
      averagePerformance: number | null
    }[]
    points: {
      clientId: number
      clientName: string
      intensity: string
      level: number
      performance: number
    }[]
  }[]
  comparison: {
    programId: number
    programName: string
    coefficient: number | null
    strength: CorrelationStrength | null
    clients: number
    sessions: number
  }[]
}

/** Ejercicio abandonado por los clientes (RF-28). */
export type AbandonedExercise = {
  rank: number
  exerciseId: number
  name: string
  creator: { id: number; name: string }
  programs: ReportProgram[]
  assignedClients: number
  abandonedClients: number
  abandonmentRate: number
}

export type ExerciseAbandonmentReport = {
  generatedAt: string
  period: { months: number; cutoffDate: string }
  summary: {
    exercisesAnalyzed: number
    assignments: number
    abandonedAssignments: number
    abandonmentRate: number
  }
  exercises: AbandonedExercise[]
}

export type AdjustmentPerformanceStatus =
  | 'POR_ENCIMA'
  | 'IGUAL'
  | 'POR_DEBAJO'
  | 'SIN_DATOS'

/** Cliente con ajuste de rutina frente a la media de su sede (RF-29). */
export type AdjustmentPerformanceRow = {
  clientId: number
  clientName: string
  locationId: number
  locationName: string
  programId: number
  programName: string
  adjustmentRequests: number
  clientSessions: number
  clientAverage: number | null
  locationSessions: number
  locationAverage: number | null
  difference: number | null
  status: AdjustmentPerformanceStatus
}

export type AdjustmentPerformanceReport = {
  rows: AdjustmentPerformanceRow[]
  byLocationProgram: {
    locationId: number
    locationName: string
    programId: number
    programName: string
    adjustedClients: number
    adjustedAverage: number | null
    locationAverage: number | null
    difference: number | null
  }[]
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
  | AdminProgressReport
  | GeneratedRoutinesReport
  | TopExercisesReport
  | ValidationsReport
  | RoutinePerformanceReport
  | RoutineComparisonReport
  | IntensityPerformanceReport
  | ExerciseAbandonmentReport
  | AdjustmentPerformanceReport