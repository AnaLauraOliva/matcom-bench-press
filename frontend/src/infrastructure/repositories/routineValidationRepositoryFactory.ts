import type { RoutineValidationRepository } from '../../application/ports/RoutineValidationRepository'
import { MockRoutineValidationRepository } from './MockRoutineValidationRepository'

/**
 * Selecciona el adaptador de validación de rutinas.
 *
 * shortcut: el backend aún no expone la validación; cuando lo haga, sustituir
 * el mock por un adaptador HTTP aquí.
 */
export function createRoutineValidationRepository(): RoutineValidationRepository {
  return new MockRoutineValidationRepository()
}
