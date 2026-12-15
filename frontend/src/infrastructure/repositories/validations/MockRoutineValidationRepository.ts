import type { RoutineValidationRepository } from '../../../application/ports/RoutineValidationRepository'

/**
 * Mock de la validación de rutinas.
 *
 * No persiste nada: permite probar el flujo de decisiones con `VITE_USE_MOCK=true`.
 */
export class MockRoutineValidationRepository implements RoutineValidationRepository {
  async decide(): Promise<void> {}
}
