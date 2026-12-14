import type { RoutineAdjustmentRequest } from '../../../domain/entities/RoutineAdjustmentRequest'
import type { AdjustmentRequestRepository } from '../../ports/AdjustmentRequestRepository'

/**
 * Obtiene las solicitudes de ajuste del entrenador que aún están pendientes
 * de atender.
 *
 * Las de `En revisión`, `Aplicado`, `Rechazado` y `Cancelada` no se muestran:
 * ya están siendo atendidas o quedaron resueltas.
 */
export class GetOpenAdjustmentRequests {
  private readonly repository: AdjustmentRequestRepository

  constructor(repository: AdjustmentRequestRepository) {
    this.repository = repository
  }

  async execute(trainerId: number): Promise<RoutineAdjustmentRequest[]> {
    const requests = await this.repository.getRequests(trainerId)
    return requests.filter((request) => request.state === 'Pendiente')
  }
}
