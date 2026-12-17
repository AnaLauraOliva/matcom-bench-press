/** Resultado de una validación hecha por un jefe de sala. */
export type ValidatedRoutineState = 'Aprobada' | 'Rechazada'

/** Programa al que pertenece una rutina validada. */
export type ValidatedRoutinesReportProgram = {
  id: number
  name: string
}

/** Validación individual tal como aparece en el reporte. */
export type ValidatedRoutineReportItem = {
  validationId: number
  routineId: number
  routineName: string
  programs: ValidatedRoutinesReportProgram[]
  state: ValidatedRoutineState
  validationDate: string
  observations: string
}

/** Columnas por las que el backend permite ordenar el reporte. */
export type ValidatedRoutinesReportSortField =
  | 'routineName'
  | 'programs'
  | 'state'
  | 'date'
  | 'observations'

/** Dirección del ordenamiento. */
export type ValidatedRoutinesReportSortOrder = 'asc' | 'desc'

/** Jefe de sala cuyas validaciones se consultan. */
export type ValidatedRoutinesReportValidator = {
  id: number
  /** Null si la cuenta fue eliminada y el nombre quedó anonimizado. */
  name: string | null
}

/** Consulta paginada del reporte de validaciones de un jefe de sala. */
export type ValidatedRoutinesReportQuery = {
  validatorId: number
  sortBy?: ValidatedRoutinesReportSortField
  sortOrder?: ValidatedRoutinesReportSortOrder
  page?: number
  limit?: number
}

/** Validaciones aprobadas y rechazadas en un mes. */
export type ValidatedRoutinesMonthSummary = {
  month: string
  approved: number
  rejected: number
}

/** Resumen agregado de todas las validaciones que cumplen los filtros. */
export type ValidatedRoutinesReportSummary = {
  total: number
  approved: number
  rejected: number
  byMonth: ValidatedRoutinesMonthSummary[]
}

/** Página del reporte de validaciones. */
export type ValidatedRoutinesReportPage = {
  validator: ValidatedRoutinesReportValidator
  validations: ValidatedRoutineReportItem[]
  total: number
  page: number
  limit: number
  totalPages: number
  summary: ValidatedRoutinesReportSummary
}

/** Contenido y nombre sugerido del PDF del reporte. */
export type ValidatedRoutinesReportPdf = {
  content: Blob
  fileName: string
}

/** Consulta de exportación: usa el revisor y el orden elegidos sin paginar la vista. */
export type ValidatedRoutinesReportPdfQuery = Pick<
  ValidatedRoutinesReportQuery,
  'validatorId' | 'sortBy' | 'sortOrder'
>
