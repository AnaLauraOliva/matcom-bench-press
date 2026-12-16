import type { AxiosResponse } from 'axios'

import apiClient from '../../http/apiClient'
import type { PopularExercisesReportRepository } from '../../../application/ports/PopularExercisesReportRepository'
import type {
  PopularExercisesReport,
  PopularExercisesReportPdf,
  PopularExercisesReportQuery,
} from '../../../domain/entities/PopularExercisesReport'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import {
  mapPopularExercisesReport,
  type ApiPopularExercisesReport,
} from './popularExercisesReportMapper'

const LOAD_ERROR_FALLBACK = 'No se pudo cargar el reporte de ejercicios populares.'
const EXPORT_ERROR_FALLBACK = 'No se pudo exportar el reporte a PDF.'

/** Construye la query del endpoint con los campos definidos y, si aplica, el formato PDF. */
function buildQueryParams(
  query: PopularExercisesReportQuery,
  format?: 'pdf',
): Record<string, string | number> {
  const params: Record<string, string | number> = {}

  if (query.limit !== undefined) params.limit = query.limit
  if (query.sortBy !== undefined) params.sortBy = query.sortBy
  if (query.sortOrder !== undefined) params.sortOrder = query.sortOrder
  if (format !== undefined) params.format = format

  return params
}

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
function extractPdfFileName(
  headers: AxiosResponse['headers'],
  programId: number,
): string {
  const disposition = readHeader(headers, 'content-disposition')
  const match = disposition?.match(/filename="?([^";]+)"?/i)
  const fileName = match?.[1]?.trim()

  return fileName && fileName.length > 0
    ? fileName
    : `reporte-ejercicios-frecuentes-programa-${programId}.pdf`
}

/**
 * Adaptador HTTP del reporte de ejercicios populares.
 *
 * GET /programs/:id/top-exercises devuelve el ranking y los datos para gráficos
 * en JSON o, con `format=pdf`, un PDF formateado por el backend.
 */
export class HttpPopularExercisesReportRepository
  implements PopularExercisesReportRepository
{
  async getReport(
    query: PopularExercisesReportQuery,
  ): Promise<PopularExercisesReport> {
    try {
      const response = await apiClient.get<ApiPopularExercisesReport>(
        `/programs/${query.programId}/top-exercises`,
        { params: buildQueryParams(query) },
      )
      return mapPopularExercisesReport(response.data)
    } catch (error) {
      throw new Error(getApiErrorMessage(error, LOAD_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }

  async exportPdf(
    query: PopularExercisesReportQuery,
  ): Promise<PopularExercisesReportPdf> {
    try {
      const response = await apiClient.get<Blob>(
        `/programs/${query.programId}/top-exercises`,
        {
          params: buildQueryParams(query, 'pdf'),
          responseType: 'blob',
        },
      )

      return {
        content: response.data,
        fileName: extractPdfFileName(response.headers, query.programId),
      }
    } catch (error) {
      throw new Error(getApiErrorMessage(error, EXPORT_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }
}
