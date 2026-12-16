import type { AxiosResponse } from 'axios'

import apiClient from '../../http/apiClient'
import type { GeneratedRoutinesReportRepository } from '../../../application/ports/GeneratedRoutinesReportRepository'
import type {
  GeneratedRoutinesReportPage,
  GeneratedRoutinesReportPdf,
  GeneratedRoutinesReportQuery,
} from '../../../domain/entities/GeneratedRoutinesReport'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import {
  mapGeneratedRoutinesReport,
  type ApiGeneratedRoutinesReportPage,
} from './generatedRoutinesReportMapper'

const LOAD_ERROR_FALLBACK = 'No se pudo cargar el reporte de rutinas generadas.'
const EXPORT_ERROR_FALLBACK = 'No se pudo exportar el reporte a PDF.'

/** Construye la query del endpoint con los campos definidos y, si aplica, el formato PDF. */
function buildQueryParams(
  query: GeneratedRoutinesReportQuery,
  format?: 'pdf',
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    programId: query.programId,
  }

  if (query.sortBy !== undefined) params.sortBy = query.sortBy
  if (query.sortOrder !== undefined) params.sortOrder = query.sortOrder
  if (query.page !== undefined) params.page = query.page
  if (query.limit !== undefined) params.limit = query.limit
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
    : `reporte-rutinas-autogeneradas-programa-${programId}.pdf`
}

/**
 * Adaptador HTTP del reporte de rutinas generadas.
 *
 * GET /report/routine devuelve la página en JSON o, con `format=pdf`, un PDF
 * ya formateado por el backend con el orden solicitado.
 */
export class HttpGeneratedRoutinesReportRepository
  implements GeneratedRoutinesReportRepository
{
  async getReport(
    query: GeneratedRoutinesReportQuery,
  ): Promise<GeneratedRoutinesReportPage> {
    try {
      const response = await apiClient.get<ApiGeneratedRoutinesReportPage>(
        '/report/routine',
        { params: buildQueryParams(query) },
      )
      return mapGeneratedRoutinesReport(response.data)
    } catch (error) {
      throw new Error(getApiErrorMessage(error, LOAD_ERROR_FALLBACK), {
        cause: error,
      })
    }
  }

  async exportPdf(
    query: GeneratedRoutinesReportQuery,
  ): Promise<GeneratedRoutinesReportPdf> {
    try {
      const response = await apiClient.get<Blob>('/report/routine', {
        params: buildQueryParams(query, 'pdf'),
        responseType: 'blob',
      })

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
