import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../../domain/entities/TrainerProfile'
import type { TrainerProfileCommandRepository } from '../../ports/TrainerProfileRepository'

/** Actualiza los datos editables del perfil del entrenador. */
export class UpdateTrainerProfile {
  private readonly repository: TrainerProfileCommandRepository

  constructor(repository: TrainerProfileCommandRepository) {
    this.repository = repository
  }

  /** Valida los campos y la contraseña opcional antes de persistir. */
  execute(
    idUser: number,
    input: UpdateTrainerProfileInput,
  ): Promise<TrainerProfile> {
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
