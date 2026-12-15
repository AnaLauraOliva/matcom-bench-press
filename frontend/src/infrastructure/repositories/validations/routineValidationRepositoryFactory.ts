import type { RoutineValidationRepository } from '../../../application/ports/RoutineValidationRepository'
import { HttpRoutineValidationRepository } from './HttpRoutineValidationRepository'
import { MockRoutineValidationRepository } from './MockRoutineValidationRepository'

/**
 * Selecciona el adaptador de validación de rutinas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createRoutineValidationRepository(): RoutineValidationRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockRoutineValidationRepository()
    : new HttpRoutineValidationRepository()
}
