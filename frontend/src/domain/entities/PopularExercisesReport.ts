import type { IntensityLevel, MuscleGroup } from './Exercise'

/** Ejercicio del ranking de los más usados en las rutinas aprobadas de un programa. */
export type PopularExerciseReportItem = {
  rank: number
  exerciseId: number
  name: string
  intensity: IntensityLevel
  muscleGroups: MuscleGroup[]
  routinesCount: number
  usagePercentage: number
}

/** Columnas del ranking general que el backend permite ordenar. */
export type PopularExercisesReportSortField =
  | 'name'
  | 'intensity'
  | 'routinesCount'
  | 'usagePercentage'

/** Dirección del ordenamiento. */
export type PopularExercisesReportSortOrder = 'asc' | 'desc'

/** Consulta del reporte de ejercicios populares de un programa. */
export type PopularExercisesReportQuery = {
  programId: number
  limit?: number
  sortBy?: PopularExercisesReportSortField
  sortOrder?: PopularExercisesReportSortOrder
}

/** Participación de una intensidad en el total de usos. */
export type PopularExercisesIntensitySummary = {
  intensity: IntensityLevel
  exercises: number
  uses: number
  percentage: number
}

/** Participación de un grupo muscular en el total de usos por grupo. */
export type PopularExercisesMuscleGroupSummary = {
  muscleGroupId: number
  name: string
  exercises: number
  uses: number
  percentage: number
}

/** Datos agregados para los gráficos y tarjetas del reporte. */
export type PopularExercisesReportSummary = {
  totalFinalRoutines: number
  distinctExercises: number
  totalUses: number
  usageByIntensity: PopularExercisesIntensitySummary[]
  usageByMuscleGroup: PopularExercisesMuscleGroupSummary[]
}

/** Reporte de ejercicios populares de un programa. */
export type PopularExercisesReport = {
  program: { id: number; name: string }
  totalFinalRoutines: number
  exercises: PopularExerciseReportItem[]
  summary: PopularExercisesReportSummary
}

/** Contenido y nombre sugerido del PDF del reporte. */
export type PopularExercisesReportPdf = {
  content: Blob
  fileName: string
}
