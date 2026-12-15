import type { RoutineValidationRepository } from '../../ports/RoutineValidationRepository'
import type { RoutineValidationInput } from '../../../domain/entities/Routine'

/**
 * Registra la decisión de validación de una rutina.
 *
 * Rechazar una rutina exige observaciones para el entrenador; sin ellas no se
 * envía la decisión.
 */
export class ValidateRoutine {
  private readonly repository: RoutineValidationRepository

  constructor(repository: RoutineValidationRepository) {
    this.repository = repository
  }

  execute(input: RoutineValidationInput): Promise<void> {
    if (input.decision === 'reject' && !input.observations?.trim()) {
      return Promise.reject(new Error('Las observaciones son obligatorias para rechazar una rutina.'))
    }

    return this.repository.decide(input)
  }
}
