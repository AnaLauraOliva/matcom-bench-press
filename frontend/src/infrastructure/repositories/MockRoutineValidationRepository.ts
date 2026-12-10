import type { RoutineValidationRepository } from '../../application/ports/RoutineValidationRepository'

/**
 * Mock de la validación de rutinas.
 *
 * No persiste nada: solo permite probar el flujo de decisiones mientras el
 * backend no exponga el endpoint correspondiente.
 */
export class MockRoutineValidationRepository implements RoutineValidationRepository {
  async decide(): Promise<void> {}
}
