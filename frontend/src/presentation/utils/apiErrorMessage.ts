import axios from 'axios'

/** Cuerpo de error devuelto por el backend. */
type ApiErrorBody = {
  error?: {
    message?: string
    details?: { field?: string; message?: string }[]
  }
}

/**
 * Devuelve el mensaje del backend en un error HTTP y, si lo hay, el detalle de
 * los campos inválidos. Si no hay mensaje remoto usa el local o un texto de
 * reserva.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const apiError = error.response?.data?.error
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

  return error instanceof Error && error.message ? error.message : fallback
}
