import type { RoutineComparisonRepository } from '../../../application/ports/RoutineComparisonRepository'
import { HttpRoutineComparisonRepository } from './HttpRoutineComparisonRepository'
import { MockRoutineComparisonRepository } from './MockRoutineComparisonRepository'

/**
 * Selecciona el adaptador de la comparación de rutinas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createRoutineComparisonRepository(): RoutineComparisonRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockRoutineComparisonRepository()
    : new HttpRoutineComparisonRepository()
}
