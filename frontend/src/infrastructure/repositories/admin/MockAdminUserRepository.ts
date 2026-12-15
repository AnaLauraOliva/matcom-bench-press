import type { AdminUserRepository } from '../../../application/ports/AdminUserRepository'
import type { AdminUser } from '../../../domain/entities/AdminUser'

/** Repositorio en memoria usado por pruebas y por `VITE_USE_MOCK=true`. */
export class MockAdminUserRepository implements AdminUserRepository {
  private users: AdminUser[] = [
    {
      idUser: 2,
      name: 'Ana Pérez',
      email: 'ana.perez@gym.test',
      phone: '+5355550002',
      role: 'CLIENT',
      active: true,
      registerDate: '2026-10-02',
      detail: 'Sede Centro',
    },
    {
      idUser: 3,
      name: 'Carlos Pérez',
      email: 'carlos.perez@gym.test',
      phone: '+5355550003',
      role: 'TRAINER',
      active: true,
      registerDate: '2026-09-14',
      detail: 'Fuerza e hipertrofia',
    },
    {
      idUser: 4,
      name: 'María González',
      email: 'maria.gonzalez@gym.test',
      phone: '+5355550004',
      role: 'HEAD_TRAINER',
      active: false,
      registerDate: '2026-08-20',
      detail: 'Movilidad y bienestar',
    },
    {
      idUser: 5,
      name: 'Light Yagami',
      email: 'light.yagami@gym.test',
      phone: '+5355550005',
      role: 'CLIENT',
      active: true,
      registerDate: '2026-11-01',
      detail: 'Sede Norte',
    },
  ]

  async getAll(): Promise<AdminUser[]> {
    return [...this.users]
  }

  async deleteUser(idUser: number): Promise<void> {
    this.users = this.users.filter((user) => user.idUser !== idUser)
  }

  async deactivateUser(idUser: number): Promise<void> {
    this.users = this.users.map((user) =>
      user.idUser === idUser ? { ...user, active: false } : user,
    )
  }
}
