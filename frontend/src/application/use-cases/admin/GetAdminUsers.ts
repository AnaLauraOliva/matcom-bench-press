import type { AdminUser } from '../../../domain/entities/AdminUser'
import type { AdminUserQueryRepository } from '../../ports/AdminUserRepository'

/** Obtiene el listado de usuarios gestionables desde el panel de administración. */
export class GetAdminUsers {
  private readonly repository: AdminUserQueryRepository

  constructor(repository: AdminUserQueryRepository) {
    this.repository = repository
  }

  execute(): Promise<AdminUser[]> {
    return this.repository.getAll()
  }
}
