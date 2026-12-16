import apiClient from '../../http/apiClient'
import { downloadReportPdf as fetchPdfFromApi } from '../../http/downloadReportPdf'
import type {
  AdminReportPdfRequest,
  AdminReportRepository,
  ReportFilters,
} from '../../../application/ports/AdminReportRepository'
import type {
  AdjustmentPerformanceReport,
  AdminProgressReport,
  ExerciseAbandonmentReport,
  GeneratedRoutineRow,
  GeneratedRoutinesReport,
  IntensityPerformanceReport,
  ReportValidator,
  RoutineComparisonReport,
  RoutinePerformanceReport,
  TopExercisesReport,
  ValidationRow,
  ValidationsReport,
} from '../../../domain/entities/AdminReports'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'

const PAGE_LIMIT = 100
const PROGRESS_RECENT_LIMIT = 50

type ApiPage<T> = {
  items: T[]
  totalPages: number
}

type ReportPage = Record<string, unknown> & {
  totalPages?: number
}

type ApiTrainer = {
  trainerId: number
  name: string
  isHeadTrainer: boolean
}

type ApiClientUser = {
  idUser: number
  name: string
}

/** Elimina los filtros sin valor para no enviar parámetros vacíos al backend. */
export function reportParams(
  filters: object | undefined,
): Record<string, string | number> {
  const params: Record<string, string | number> = {}

  for (const [key, value] of Object.entries(filters ?? {})) {
    if ((typeof value === 'string' || typeof value === 'number') && value !== '') {
      params[key] = value
    }
  }

  return params
}

function extractApiError(error: unknown, fallback: string): Error {
  return new Error(getApiErrorMessage(error, fallback))
}

async function request<T>(
  path: string,
  params: Record<string, string | number>,
  fallback: string,
): Promise<T> {
  try {
    const response = await apiClient.get<T>(path, { params })
    return response.data
  } catch (error) {
    throw extractApiError(error, fallback)
  }
}

/**
 * Recupera todas las páginas de un reporte paginado para mostrarlo completo.
 * El backend calcula `summary` sobre el conjunto total, no sobre la página.
 */
async function requestAllPages<T, R>(
  path: string,
  params: Record<string, string | number>,
  key: 'routines' | 'validations',
  fallback: string,
  build: (page: ReportPage, items: T[]) => R,
): Promise<R> {
  const firstPage = await request<ReportPage>(
    path,
    { ...params, page: 1, limit: PAGE_LIMIT },
    fallback,
  )

  const remainingPages = await Promise.all(
    Array.from(
      { length: Math.max(0, (firstPage.totalPages ?? 1) - 1) },
      (_, index) =>
        request<ReportPage>(
          path,
          { ...params, page: index + 2, limit: PAGE_LIMIT },
          fallback,
        ),
    ),
  )

  const items = [firstPage, ...remainingPages].flatMap(
    (page) => (page[key] as T[] | undefined) ?? [],
  )
  return build(firstPage, items)
}

/** Adaptador HTTP de los reportes globales del panel administración. */
export class HttpAdminReportRepository implements AdminReportRepository {
  async getValidators(): Promise<ReportValidator[]> {
    try {
      const firstPage = await apiClient.get<ApiPage<ApiTrainer>>('/trainers', {
        params: { page: 1, limit: PAGE_LIMIT, isHeadTrainer: true },
      })

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, (firstPage.data.totalPages ?? 1) - 1) },
          (_, index) =>
            apiClient
              .get<ApiPage<ApiTrainer>>('/trainers', {
                params: {
                  page: index + 2,
                  limit: PAGE_LIMIT,
                  isHeadTrainer: true,
                },
              })
              .then((response) => response.data),
        ),
      )

      return [firstPage.data, ...remainingPages]
        .flatMap((page) => page.items)
        .filter((trainer) => trainer.isHeadTrainer)
        .map((trainer) => ({ id: trainer.trainerId, name: trainer.name }))
        .sort((left, right) =>
          (left.name ?? '').localeCompare(right.name ?? '', 'es'),
        )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de revisores.')
    }
  }

  async getClients(): Promise<ReportValidator[]> {
    try {
      const firstPage = await apiClient.get<ApiPage<ApiClientUser>>('/users', {
        params: { page: 1, limit: PAGE_LIMIT, role: 'CLIENT' },
      })

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, (firstPage.data.totalPages ?? 1) - 1) },
          (_, index) =>
            apiClient
              .get<ApiPage<ApiClientUser>>('/users', {
                params: {
                  page: index + 2,
                  limit: PAGE_LIMIT,
                  role: 'CLIENT',
                },
              })
              .then((response) => response.data),
        ),
      )

      return [firstPage.data, ...remainingPages]
        .flatMap((page) => page.items)
        .map((client) => ({ id: client.idUser, name: client.name }))
        .sort((left, right) =>
          (left.name ?? '').localeCompare(right.name ?? '', 'es'),
        )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de clientes.')
    }
  }

  getProgressReport(
    filters?: ReportFilters & {
      clientId?: number
      programId?: number
      routineId?: number
    },
  ): Promise<AdminProgressReport> {
    return request(
      '/report/progress',
      { ...reportParams(filters), recentLimit: PROGRESS_RECENT_LIMIT },
      'No se pudo cargar el reporte general de progreso.',
    )
  }

  getGeneratedRoutines(
    programId: number,
    filters?: ReportFilters,
  ): Promise<GeneratedRoutinesReport> {
    return requestAllPages<GeneratedRoutineRow, GeneratedRoutinesReport>(
      '/report/routine',
      { ...reportParams(filters), programId },
      'routines',
      'No se pudo cargar el reporte de rutinas generadas.',
      (page, routines) => ({
        program: page.program as GeneratedRoutinesReport['program'],
        routines,
        total: (page.total as number) ?? routines.length,
      }),
    )
  }

  getTopExercises(programId: number): Promise<TopExercisesReport> {
    return request(
      `/programs/${programId}/top-exercises`,
      {},
      'No se pudo cargar el reporte de ejercicios populares.',
    )
  }

  getValidations(
    validatorId: number,
    filters?: ReportFilters & { state?: 'Aprobada' | 'Rechazada' },
  ): Promise<ValidationsReport> {
    return requestAllPages<ValidationRow, ValidationsReport>(
      `/validators/${validatorId}/routines`,
      reportParams(filters),
      'validations',
      'No se pudo cargar el reporte de validaciones.',
      (page, validations) => ({
        validator: page.validator as ValidationsReport['validator'],
        validations,
        total: (page.total as number) ?? validations.length,
        summary: (page.summary as ValidationsReport['summary']) ?? {
          total: validations.length,
          approved: validations.filter((item) => item.state === 'Aprobada').length,
          rejected: validations.filter((item) => item.state === 'Rechazada').length,
          byMonth: [],
        },
      }),
    )
  }

  getRoutinePerformance(
    filters?: ReportFilters & { routineId?: number },
  ): Promise<RoutinePerformanceReport> {
    return request(
      '/report/routine-performance',
      reportParams(filters),
      'No se pudo cargar el reporte de desempeño en rutinas.',
    )
  }

  getRoutineComparison(
    ids: readonly number[],
  ): Promise<RoutineComparisonReport> {
    return request(
      '/routines/comparison',
      { ids: ids.join(',') },
      'No se pudo comparar las rutinas.',
    )
  }

  getIntensityPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<IntensityPerformanceReport> {
    return request(
      '/report/intensity-performance',
      reportParams(filters),
      'No se pudo cargar el análisis de intensidad y rendimiento.',
    )
  }

  getExerciseAbandonment(
    filters?: ReportFilters & { programId?: number },
  ): Promise<ExerciseAbandonmentReport> {
    return request(
      '/report/exercise-abandonment',
      reportParams(filters),
      'No se pudo cargar el reporte de abandono de ejercicios.',
    )
  }

  getAdjustmentPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<AdjustmentPerformanceReport> {
    return request(
      '/report/adjustment-performance',
      reportParams(filters),
      'No se pudo cargar el reporte de desempeño tras ajustes.',
    )
  }

  downloadReportPdf(
    pdfRequest: AdminReportPdfRequest,
    fallbackFileName: string,
  ): Promise<void> {
    switch (pdfRequest.tab) {
      case 'progress':
        return fetchPdfFromApi(
          '/report/progress',
          {
            ...reportParams(pdfRequest.filters),
            recentLimit: PROGRESS_RECENT_LIMIT,
          },
          fallbackFileName,
        )
      case 'generated':
        return fetchPdfFromApi(
          '/report/routine',
          { ...reportParams(pdfRequest.filters), programId: pdfRequest.programId },
          fallbackFileName,
        )
      case 'popular':
        return fetchPdfFromApi(
          `/programs/${pdfRequest.programId}/top-exercises`,
          {},
          fallbackFileName,
        )
      case 'validations':
        return fetchPdfFromApi(
          `/validators/${pdfRequest.validatorId}/routines`,
          reportParams(pdfRequest.filters),
          fallbackFileName,
        )
      case 'performance':
        return fetchPdfFromApi(
          '/report/routine-performance',
          reportParams(pdfRequest.filters),
          fallbackFileName,
        )
      case 'comparison':
        return fetchPdfFromApi(
          '/routines/comparison',
          { ids: pdfRequest.ids.join(',') },
          fallbackFileName,
        )
      case 'intensity':
        return fetchPdfFromApi(
          '/report/intensity-performance',
          reportParams(pdfRequest.filters),
          fallbackFileName,
        )
      case 'abandonment':
        return fetchPdfFromApi(
          '/report/exercise-abandonment',
          reportParams(pdfRequest.filters),
          fallbackFileName,
        )
      case 'adjustments':
        return fetchPdfFromApi(
          '/report/adjustment-performance',
          reportParams(pdfRequest.filters),
          fallbackFileName,
        )
    }
  }
}