import type { GymProgram } from '../../../domain/entities/ClientProfile'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el catálogo completo de programas de entrenamiento del gimnasio. */
export class GetGymPrograms {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de programas disponibles. */
  execute(): Promise<GymProgram[]> {
    return this.repository.getGymPrograms()
  }
}