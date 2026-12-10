import type { RoutineValidationInput } from '../../domain/entities/Routine'

/**
 * Contrato para registrar la decisión del jefe de sala sobre una rutina.
 *
 * El adaptador HTTP lo implementará cuando el backend exponga el endpoint de
 * validación; hasta entonces existe un mock para probar el flujo.
 */
export interface RoutineValidationRepository {
  decide(input: RoutineValidationInput): Promise<void>
}
