import type {
  GeneratedRoutineReportItem,
  GeneratedRoutinesReportPage,
} from '../../../domain/entities/GeneratedRoutinesReport'

/** Parámetros de generación tal como los devuelve el API. */
export type ApiGenerationParameters = {
  strength: number
  cardio: number
  flexibility: number
  exercisesNumber: number
}

/** Rutina generada tal como la devuelve GET /report/routine. */
export type ApiGeneratedRoutineReportItem = {
  routineId: number
  routineName: string
  creatorId: number
  creatorName: string
  date: string
  parameters: ApiGenerationParameters
}

/** Página del reporte devuelta por GET /report/routine. */
export type ApiGeneratedRoutinesReportPage = {
  program: { id: number; name: string }
  routines: ApiGeneratedRoutineReportItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

/** Convierte la respuesta del API en la página de dominio, sin el resumen no usado. */
export function mapGeneratedRoutinesReport(
  api: ApiGeneratedRoutinesReportPage,
): GeneratedRoutinesReportPage {
  const routines: GeneratedRoutineReportItem[] = api.routines.map((routine) => ({
    ...routine,
    parameters: { ...routine.parameters },
  }))

  return {
    program: { ...api.program },
    routines,
    total: api.total,
    page: api.page,
    limit: api.limit,
    totalPages: api.totalPages,
  }
}
