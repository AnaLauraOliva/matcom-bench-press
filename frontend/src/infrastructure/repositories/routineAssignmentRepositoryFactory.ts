import type { RoutineAssignmentRepository } from '../../application/ports/RoutineAssignmentRepository'
import { MockRoutineAssignmentRepository } from './MockRoutineAssignmentRepository'

/**
 * Selecciona el adaptador de asignación de rutinas.
 *
 * shortcut: el backend aún no expone la consulta de clientes en espera ni la
 * asignación; cuando lo haga, sustituir el mock por un adaptador HTTP aquí.
 */
export function createRoutineAssignmentRepository(): RoutineAssignmentRepository {
  return new MockRoutineAssignmentRepository()
}
