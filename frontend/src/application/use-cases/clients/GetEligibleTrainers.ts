import type { TrainerOption } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/**
 * Obtiene los entrenadores activos con permiso en al menos un programa
 * de la rutina indicada para atender una solicitud de ajuste.
 */
export class GetEligibleTrainers {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta para una rutina específica. */
  execute(routineId: number): Promise<TrainerOption[]> {
    if (!Number.isInteger(routineId) || routineId <= 0) {
      return Promise.reject(new Error('Identificador de rutina no válido.'))
    }
    return this.repository.getEligibleTrainersForRoutine(routineId)
  }
}