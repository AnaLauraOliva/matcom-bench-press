import type { WorkoutSession } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el historial de sesiones de entrenamiento registradas por el cliente. */
export class GetClientSessions {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del historial de sesiones. */
  execute(idUser: number): Promise<WorkoutSession[]> {
    return this.repository.getSessions(idUser)
  }
}