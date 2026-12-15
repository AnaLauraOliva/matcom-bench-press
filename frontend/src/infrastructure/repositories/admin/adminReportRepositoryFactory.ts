import type { AdminReportRepository } from '../../../application/ports/AdminReportRepository'
import { HttpAdminReportRepository } from './HttpAdminReportRepository'
import { MockAdminReportRepository } from './MockAdminReportRepository'

/**
 * Selecciona el adaptador de reportes según `VITE_USE_MOCK`.
 * Solo el valor exacto `true` activa los datos de ejemplo.
 */
export function createAdminReportRepository(): AdminReportRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockAdminReportRepository()
    : new HttpAdminReportRepository()
}
