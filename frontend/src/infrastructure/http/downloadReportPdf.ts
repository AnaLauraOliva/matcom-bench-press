import axios from 'axios'

import { getApiErrorMessage } from '../../shared/http/apiErrorMessage'
import apiClient from './apiClient'

type ApiErrorBody = {
  error?: {
    message?: string
    details?: { field?: string; message?: string }[]
  }
}

function normalizeFileName(rawName: string): string {
  const trimmed = rawName.trim()
  if (!trimmed) return 'reporte.pdf'
  return trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`
}

function readContentDisposition(headers: unknown): string | null {
  if (!headers || typeof headers !== 'object') return null

  const headerMap = headers as Record<string, unknown> & {
    get?: (name: string) => unknown
  }
  const value =
    typeof headerMap.get === 'function'
      ? headerMap.get('content-disposition')
      : headerMap['content-disposition']

  return typeof value === 'string' ? value : null
}

function extractFileName(disposition: string | null, fallback: string): string {
  if (!disposition) return normalizeFileName(fallback)

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return normalizeFileName(decodeURIComponent(utf8Match[1]))
    } catch {
      return normalizeFileName(utf8Match[1])
    }
  }

  const plainMatch = disposition.match(/filename="?([^";]+)"?/i)
  if (plainMatch?.[1]) {
    return normalizeFileName(plainMatch[1])
  }

  return normalizeFileName(fallback)
}

function formatApiErrorBody(body: ApiErrorBody, fallback: string): string {
  const apiError = body.error
  if (!apiError?.message) return fallback

  const details = (apiError.details ?? [])
    .map((detail) =>
      [detail.field, detail.message].filter(Boolean).join(': '),
    )
    .filter((detail) => detail.length > 0)

  return details.length > 0
    ? `${apiError.message} ${details.join('; ')}`
    : apiError.message
}

async function extractBlobErrorMessage(
  error: unknown,
  fallback: string,
): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text()
      const parsed = JSON.parse(text) as ApiErrorBody
      return formatApiErrorBody(parsed, fallback)
    } catch {
      return fallback
    }
  }

  return getApiErrorMessage(error, fallback)
}

function cleanParams(
  params?: Record<string, string | number | undefined>,
): Record<string, string | number> {
  const query: Record<string, string | number> = { format: 'pdf' }

  for (const [key, value] of Object.entries(params ?? {})) {
    if ((typeof value === 'string' || typeof value === 'number') && value !== '') {
      query[key] = value
    }
  }

  return query
}

/**
 * Descarga un reporte en PDF directamente desde un endpoint del backend que
 * soporta `?format=pdf`.
 */
export async function downloadReportPdf(
  path: string,
  params: Record<string, string | number | undefined> | undefined,
  fallbackFileName: string,
): Promise<void> {
  try {
    const response = await apiClient.get<Blob>(path, {
      params: cleanParams(params),
      responseType: 'blob',
    })

    const fileName = extractFileName(
      readContentDisposition(response.headers),
      fallbackFileName,
    )

    const blobUrl = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = fileName
    document.body.appendChild(link)

    try {
      link.click()
    } finally {
      link.remove()
      URL.revokeObjectURL(blobUrl)
    }
  } catch (error) {
    const message = await extractBlobErrorMessage(
      error,
      'No se pudo descargar el PDF.',
    )
    throw new Error(message, { cause: error })
  }
}