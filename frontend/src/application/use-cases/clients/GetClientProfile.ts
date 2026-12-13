import type { ClientProfile } from '../../../domain/entities/ClientProfile'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el perfil del cliente junto con sus programas inscritos. */
export class GetClientProfile {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del perfil para el identificador indicado. */
  execute(idUser: number): Promise<ClientProfile> {
    return this.repository.getProfileById(idUser)
  }
}