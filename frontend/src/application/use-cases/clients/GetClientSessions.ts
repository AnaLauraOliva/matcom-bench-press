import type { WorkoutSession } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el historial de sesiones registradas por el cliente. */
export class GetClientSessions {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de sesiones para el usuario indicado. */
  execute(idUser: number): Promise<WorkoutSession[]> {
    return this.repository.getSessions(idUser)
  }
}