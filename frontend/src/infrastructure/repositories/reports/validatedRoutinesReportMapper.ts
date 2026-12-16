import type {
  ValidatedRoutineReportItem,
  ValidatedRoutinesReportPage,
  ValidatedRoutineState,
} from '../../../domain/entities/ValidatedRoutinesReport'

/** Validación tal como la devuelve GET /validators/:id/routines. */
export type ApiValidatedRoutineReportItem = {
  validationId: number
  routineId: number
  routineName: string
  programs: { id: number; name: string }[]
  state: ValidatedRoutineState
  validationDate: string
  observations: string
}

/** Resumen mensual devuelto por GET /validators/:id/routines. */
export type ApiValidatedRoutinesMonthSummary = {
  month: string
  approved: number
  rejected: number
}

/** Resumen agregado devuelto por GET /validators/:id/routines. */
export type ApiValidatedRoutinesReportSummary = {
  total: number
  approved: number
  rejected: number
  byMonth: ApiValidatedRoutinesMonthSummary[]
}

/** Página del reporte devuelta por GET /validators/:id/routines. */
export type ApiValidatedRoutinesReportPage = {
  validator: { id: number; name: string | null }
  validations: ApiValidatedRoutineReportItem[]
  total: number
  page: number
  limit: number
  totalPages: number
  summary: ApiValidatedRoutinesReportSummary
}

/** Convierte la respuesta del API en la página de dominio con su resumen. */
export function mapValidatedRoutinesReport(
  api: ApiValidatedRoutinesReportPage,
): ValidatedRoutinesReportPage {
  const validations: ValidatedRoutineReportItem[] = api.validations.map(
    (validation) => ({
      validationId: validation.validationId,
      routineId: validation.routineId,
      routineName: validation.routineName,
      programs: validation.programs.map((program) => ({ ...program })),
      state: validation.state,
      validationDate: validation.validationDate,
      observations: validation.observations,
    }),
  )

  return {
    validator: { ...api.validator },
    validations,
    total: api.total,
    page: api.page,
    limit: api.limit,
    totalPages: api.totalPages,
    summary: {
      total: api.summary.total,
      approved: api.summary.approved,
      rejected: api.summary.rejected,
      byMonth: api.summary.byMonth.map((month) => ({
        month: month.month,
        approved: month.approved,
        rejected: month.rejected,
      })),
    },
  }
}
