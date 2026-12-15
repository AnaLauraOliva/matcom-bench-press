import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Actualiza los datos editables del perfil del cliente (incluyendo email, género y contraseña opcional). */
export class UpdateClientProfile {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida los campos del perfil y la contraseña opcional antes de persistir. */
  execute(
    idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    const name = input.name.trim()
    const email = input.email.trim().toLowerCase()
    const phone = input.phone.trim()
    const password = input.password?.trim() ? input.password : undefined

    if (!name) {
      return Promise.reject(new Error('El nombre es obligatorio.'))
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Promise.reject(new Error('El correo electrónico no es válido.'))
    }
    if (!phone) {
      return Promise.reject(new Error('El teléfono es obligatorio.'))
    }
    if (!Number.isInteger(input.age) || input.age < 1 || input.age > 120) {
      return Promise.reject(
        new Error('La edad debe ser un entero entre 1 y 120 años.'),
      )
    }
    if (password !== undefined && (password.length < 8 || password.length > 72)) {
      return Promise.reject(
        new Error('La nueva contraseña debe tener entre 8 y 72 caracteres.'),
      )
    }

    return this.repository.updateProfile(idUser, {
      ...input,
      name,
      email,
      phone,
      ...(password ? { password } : {}),
    })
  }
}