/** Fecha en formato corto español sin desplazarla por la zona horaria local. */
export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
