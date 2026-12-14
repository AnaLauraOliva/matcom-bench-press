import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Actualiza los datos editables del perfil del cliente. */
export class UpdateClientProfile {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida nombre, teléfono y edad antes de enviar la actualización. */
  execute(
    idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    const name = input.name.trim()
    const phone = input.phone.trim()

    if (!name) {
      return Promise.reject(new Error('El nombre es obligatorio.'))
    }
    if (!phone) {
      return Promise.reject(new Error('El teléfono es obligatorio.'))
    }
    if (!Number.isInteger(input.age) || input.age < 1 || input.age > 120) {
      return Promise.reject(
        new Error('La edad debe ser un entero entre 1 y 120 años.'),
      )
    }

    return this.repository.updateProfile(idUser, {
      ...input,
      name,
      phone,
    })
  }
}