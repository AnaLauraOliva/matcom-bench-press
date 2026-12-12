import type { RoutineAdjustmentRequest } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene las solicitudes de ajuste visibles para el cliente autenticado. */
export class GetAdjustmentRequests {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de solicitudes de ajuste. */
  execute(): Promise<RoutineAdjustmentRequest[]> {
    return this.repository.getAdjustmentRequests()
  }
}