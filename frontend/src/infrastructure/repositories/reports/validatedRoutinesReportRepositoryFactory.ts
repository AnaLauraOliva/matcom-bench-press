import type { ValidatedRoutinesReportRepository } from '../../../application/ports/ValidatedRoutinesReportRepository'
import { HttpValidatedRoutinesReportRepository } from './HttpValidatedRoutinesReportRepository'
import { MockValidatedRoutinesReportRepository } from './MockValidatedRoutinesReportRepository'

/**
 * Selecciona el adaptador del reporte de validaciones según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createValidatedRoutinesReportRepository(): ValidatedRoutinesReportRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockValidatedRoutinesReportRepository()
    : new HttpValidatedRoutinesReportRepository()
}
