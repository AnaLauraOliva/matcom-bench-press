import type { RoutineAdjustmentRequest } from '../../../domain/entities/ClientTraining'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Cancela una solicitud de ajuste abierta perteneciente al cliente. */
export class CancelAdjustmentRequest {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Ejecuta la cancelación de la solicitud indicada. */
  execute(requestId: number): Promise<RoutineAdjustmentRequest> {
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return Promise.reject(new Error('Identificador de solicitud no válido.'))
    }
    return this.repository.cancelAdjustmentRequest(requestId)
  }
}