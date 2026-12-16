import type { AdminUserCommandRepository } from '../../ports/AdminUserRepository'

/**
 * Desactiva una cuenta desde el panel de administración.
 *
 * A diferencia de la eliminación, conserva los datos personales y solo impide
 * que el usuario vuelva a iniciar sesión.
 */
export class DeactivateAdminUser {
  private readonly repository: AdminUserCommandRepository

  constructor(repository: AdminUserCommandRepository) {
    this.repository = repository
  }

  async execute(idUser: number): Promise<void> {
    if (!Number.isInteger(idUser) || idUser <= 0) {
      throw new Error('Identificador de usuario no válido')
    }

    await this.repository.deactivateUser(idUser)
  }
}
