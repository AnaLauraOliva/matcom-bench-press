import type { PopularExercisesReportRepository } from '../../../application/ports/PopularExercisesReportRepository'
import { HttpPopularExercisesReportRepository } from './HttpPopularExercisesReportRepository'
import { MockPopularExercisesReportRepository } from './MockPopularExercisesReportRepository'

/**
 * Selecciona el adaptador del reporte de ejercicios populares según
 * `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createPopularExercisesReportRepository(): PopularExercisesReportRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockPopularExercisesReportRepository()
    : new HttpPopularExercisesReportRepository()
}
