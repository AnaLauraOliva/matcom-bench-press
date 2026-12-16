import type { GeneratedRoutinesReportRepository } from '../../../application/ports/GeneratedRoutinesReportRepository'
import { HttpGeneratedRoutinesReportRepository } from './HttpGeneratedRoutinesReportRepository'
import { MockGeneratedRoutinesReportRepository } from './MockGeneratedRoutinesReportRepository'

/**
 * Selecciona el adaptador del reporte de rutinas generadas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createGeneratedRoutinesReportRepository(): GeneratedRoutinesReportRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockGeneratedRoutinesReportRepository()
    : new HttpGeneratedRoutinesReportRepository()
}
