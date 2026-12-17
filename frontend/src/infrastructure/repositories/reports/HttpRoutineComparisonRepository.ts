import type { AxiosResponse } from 'axios'

import apiClient from '../../http/apiClient'
import type { RoutineComparisonRepository } from '../../../application/ports/RoutineComparisonRepository'
import type {
  ApiProgramRoutinesPage,
  ComparisonProgramRoutine,
  RoutineComparison,
  RoutineComparisonPdf,
} from '../../../domain/entities/RoutineComparison'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import {
  mapRoutineComparison,
  type ApiRoutineComparison,
} from './routineComparisonMapper'

const ROUTINES_PAGE_SIZE = 100
const LOAD_ERROR_FALLBACK = 'No se pudo cargar la comparación de rutinas.'
const EXPORT_ERROR_FALLBACK = 'No se pudo exportar la comparación a PDF.'
const ROUTINES_ERROR_FALLBACK = 'No se pudieron cargar las rutinas del programa.'
const DEFAULT_PDF_FILE_NAME = 'reporte-comparacion-rutinas.pdf'

/** Lee una cabecera de respuesta tanto si axios usa AxiosHeaders como un objeto plano. */
function readHeader(
  headers: AxiosResponse['headers'],
  name: string,
): string | undefined {
  if ('get' in headers && typeof headers.get === 'function') {
    const value: unknown = headers.get(name)
    if (typeof value === 'string') return value
  }

  const value: unknown = headers[name]
  return typeof value === 'string' ? value : undefined
}

/** Obtiene el nombre del PDF de Content-Disposition o usa el nombre de reserva. */
function extractPdfFileName(headers: AxiosResponse['headers']): string {
  const disposition = readHeader(headers, 'content-disposition')
  const match = disposition?.match(/filename="?([^";]+)"?/i)
  const fileName = match?.[1]?.trim()
  return fileName && fileName.length > 0 ? fileName : DEFAULT_PDF_FILE_NAME
}

/**
 * Adaptador HTTP de la comparación de rutinas.
 *
 * GET /routines/comparison devuelve el análisis en JSON o, con `format=pdf`,
 * el PDF formateado por el backend. GET /programs/:id/routines alimenta los
 * selectores con las rutinas activas del programa.
 */
export class HttpRoutineComparisonRepository
  implements RoutineComparisonRepository
{
  async compare(routineIds: readonly number[]): Promise<RoutineComparison> {
    try {
      const response = await apiClient.get<ApiRoutineComparison>(
        '/routines/comparison',
        { params: { ids: routineIds.join(',') } },
      )
      return mapRoutineComparison(response.data)
    } catch (error) {
      throw new Error(getApiErrorMessage(error, LOAD_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }

  async exportPdf(routineIds: readonly number[]): Promise<RoutineComparisonPdf> {
    try {
      const response = await apiClient.get<Blob>('/routines/comparison', {
        params: { ids: routineIds.join(','), format: 'pdf' },
        responseType: 'blob',
      })
      return {
        content: response.data,
        fileName: extractPdfFileName(response.headers),
      }
    } catch (error) {
      throw new Error(getApiErrorMessage(error, EXPORT_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }

  async getProgramRoutines(
    programId: number,
  ): Promise<ComparisonProgramRoutine[]> {
    try {
      const firstPage = await this.fetchProgramRoutinesPage(programId, 1)
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
          this.fetchProgramRoutinesPage(programId, index + 2),
        ),
      )

      return [firstPage, ...remainingPages]
        .flatMap((page) => page.routines)
        .filter((routine) => routine.is_deleted !== true)
        .map((routine) => ({ id: routine.id, name: routine.name }))
    } catch (error) {
      throw new Error(getApiErrorMessage(error, ROUTINES_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }

  private fetchProgramRoutinesPage(
    programId: number,
    page: number,
  ): Promise<ApiProgramRoutinesPage> {
    return apiClient
      .get<ApiProgramRoutinesPage>(`/programs/${programId}/routines`, {
        params: { page, limit: ROUTINES_PAGE_SIZE },
      })
      .then((response) => response.data)
  }
}
