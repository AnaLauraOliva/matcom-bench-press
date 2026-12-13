import {
  isOpenAdjustmentRequest,
  type RoutineAdjustmentRequest,
} from '../../../domain/entities/RoutineAdjustmentRequest'
import type { AdjustmentRequestRepository } from '../../ports/AdjustmentRequestRepository'

/**
 * Obtiene las solicitudes de ajuste del entrenador que siguen abiertas.
 *
 * Las resueltas y canceladas no se muestran en la lista de trabajo.
 */
export class GetOpenAdjustmentRequests {
  private readonly repository: AdjustmentRequestRepository

  constructor(repository: AdjustmentRequestRepository) {
    this.repository = repository
  }

  async execute(trainerId: number): Promise<RoutineAdjustmentRequest[]> {
    const requests = await this.repository.getRequests(trainerId)
    return requests.filter(isOpenAdjustmentRequest)
  }
}
