/** Parámetros usados al generar una rutina automáticamente. */
export type GenerationParameters = {
  /** Proporción o porcentaje de fuerza. */
  strength: number
  /** Proporción o porcentaje de cardio. */
  cardio: number
  /** Proporción o porcentaje de flexibilidad. */
  flexibility: number
  /** Cantidad total de ejercicios de la rutina. */
  exercisesNumber: number
}

/** Rutina generada automáticamente tal como aparece en el reporte. */
export type GeneratedRoutineReportItem = {
  routineId: number
  routineName: string
  creatorId: number
  creatorName: string
  date: string
  parameters: GenerationParameters
}

/** Columnas por las que el backend permite ordenar el reporte. */
export type GeneratedRoutinesReportSortField =
  | 'routineName'
  | 'creatorName'
  | 'date'
  | 'strength'
  | 'flexibility'
  | 'cardio'
  | 'exercisesNumber'

/** Dirección del ordenamiento. */
export type GeneratedRoutinesReportSortOrder = 'asc' | 'desc'

/** Consulta paginada del reporte de rutinas generadas de un programa. */
export type GeneratedRoutinesReportQuery = {
  programId: number
  sortBy?: GeneratedRoutinesReportSortField
  sortOrder?: GeneratedRoutinesReportSortOrder
  page?: number
  limit?: number
}

/** Programa al que pertenece el reporte. */
export type GeneratedRoutinesReportProgram = {
  id: number
  name: string
}

/** Rutinas generadas por cada creador en un mes. */
export type GeneratedRoutinesMonthSummary = {
  month: string
  creatorsSummary: Record<number, number>
}

/** Resumen agregado de todas las rutinas que cumplen los filtros. */
export type GeneratedRoutinesReportSummary = {
  total: number
  creatorsSummary: Record<number, number>
  byMonth: GeneratedRoutinesMonthSummary[]
}

/** Página del reporte de rutinas generadas. */
export type GeneratedRoutinesReportPage = {
  program: GeneratedRoutinesReportProgram
  routines: GeneratedRoutineReportItem[]
  total: number
  page: number
  limit: number
  totalPages: number
  summary: GeneratedRoutinesReportSummary
}

/** Contenido y nombre sugerido del PDF del reporte. */
export type GeneratedRoutinesReportPdf = {
  content: Blob
  fileName: string
}

/** Consulta de exportación: usa el programa y el orden elegidos sin paginar la vista. */
export type GeneratedRoutinesReportPdfQuery = Pick<
  GeneratedRoutinesReportQuery,
  'programId' | 'sortBy' | 'sortOrder'
>
