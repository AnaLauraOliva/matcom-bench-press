import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Actualiza los datos personales básicos del perfil del cliente. */
export class UpdateClientProfile {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida los campos obligatorios y persiste la actualización del perfil. */
  execute(idUser: number, input: UpdateClientProfileInput): Promise<ClientProfile> {
    const name = input.name.trim()
    const phone = input.phone.trim()

    if (!name) {
      throw new Error('El nombre no puede estar vacío.')
    }
    if (!phone) {
      throw new Error('El teléfono no puede estar vacío.')
    }
    if (input.age < 1 || input.age > 120) {
      throw new Error('La edad debe estar comprendida entre 1 y 120 años.')
    }

    return this.repository.updateProfile(idUser, {
      ...input,
      name,
      phone,
    })
  }
}