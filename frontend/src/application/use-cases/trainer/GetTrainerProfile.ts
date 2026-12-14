import type { TrainerProfile } from '../../../domain/entities/TrainerProfile'
import type { TrainerProfileQueryRepository } from '../../ports/TrainerProfileRepository'

/** Obtiene el perfil del entrenador autenticado. */
export class GetTrainerProfile {
  private readonly repository: TrainerProfileQueryRepository

  constructor(repository: TrainerProfileQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del perfil para el identificador indicado. */
  execute(idUser: number): Promise<TrainerProfile> {
    return this.repository.getProfileById(idUser)
  }
}
