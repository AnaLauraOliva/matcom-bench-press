import type { AdminUserCommandRepository } from '../../ports/AdminUserRepository'

/**
 * Elimina una cuenta desde el panel de administración.
 *
 * El backend realiza un borrado lógico: anonimiza los datos, bloquea la sesión
 * y conserva el identificador para no romper el historial. Rechaza dejar el
 * sistema sin administradores activos con el error `LAST_ADMIN`.
 */
export class DeleteAdminUser {
  private readonly repository: AdminUserCommandRepository

  constructor(repository: AdminUserCommandRepository) {
    this.repository = repository
  }

  async execute(idUser: number): Promise<void> {
    if (!Number.isInteger(idUser) || idUser <= 0) {
      throw new Error('Identificador de usuario no válido')
    }

    await this.repository.deleteUser(idUser)
  }
}
