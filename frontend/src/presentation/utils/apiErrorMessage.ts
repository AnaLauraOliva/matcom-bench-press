import axios from 'axios'

/**
 * Devuelve el mensaje del backend en un error HTTP y, si no lo hay, el mensaje
 * local del error o un texto de reserva.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
    return error.response?.data?.error?.message ?? fallback
  }

  return error instanceof Error && error.message ? error.message : fallback
}
