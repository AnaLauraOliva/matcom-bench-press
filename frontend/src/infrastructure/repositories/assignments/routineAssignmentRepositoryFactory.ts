import type { RoutineAssignmentRepository } from '../../../application/ports/RoutineAssignmentRepository'
import { HttpRoutineAssignmentRepository } from './HttpRoutineAssignmentRepository'
import { MockRoutineAssignmentRepository } from './MockRoutineAssignmentRepository'

/**
 * Selecciona el adaptador de asignación de rutinas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa el mock; cualquier otro usa el backend.
 */
export function createRoutineAssignmentRepository(): RoutineAssignmentRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockRoutineAssignmentRepository()
    : new HttpRoutineAssignmentRepository()
}
