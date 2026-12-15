import apiClient from '../../http/apiClient'
import type { RoutineValidationRepository } from '../../../application/ports/RoutineValidationRepository'
import type { RoutineValidationInput } from '../../../domain/entities/Routine'

/**
 * Adaptador HTTP de la validación de rutinas.
 *
 * - Aprobar: POST /validation/routines/:id/accept, sin cuerpo.
 * - Rechazar: POST /validation/routines/:id/reject, con { observations }.
 */
export class HttpRoutineValidationRepository implements RoutineValidationRepository {
  async decide(input: RoutineValidationInput): Promise<void> {
    if (input.decision === 'approve') {
      await apiClient.post(`/validation/routines/${input.routineId}/accept`)
      return
    }

    await apiClient.post(`/validation/routines/${input.routineId}/reject`, {
      observations: input.observations?.trim() ?? '',
    })
  }
}
