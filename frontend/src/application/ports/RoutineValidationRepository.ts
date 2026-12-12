import type { RoutineValidationInput } from '../../domain/entities/Routine'

/** Contrato para registrar la decisión del jefe de sala sobre una rutina. */
export interface RoutineValidationRepository {
  decide(input: RoutineValidationInput): Promise<void>
}
