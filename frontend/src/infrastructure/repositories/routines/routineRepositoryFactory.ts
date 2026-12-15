import type { RoutineRepository } from '../../../application/ports/RoutineRepository'
import { HttpRoutineRepository } from './HttpRoutineRepository'
import { MockRoutineRepository } from './MockRoutineRepository'

/**
 * Selecciona el adaptador de rutinas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createRoutineRepository(): RoutineRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockRoutineRepository()
    : new HttpRoutineRepository()
}
