import type { AdminUserRepository } from '../../../application/ports/AdminUserRepository'
import type { AdminUser } from '../../../domain/entities/AdminUser'

/** Repositorio en memoria usado por pruebas y por `VITE_USE_MOCK=true`. */
export class MockAdminUserRepository implements AdminUserRepository {
  private users: AdminUser[] = [
    {
      idUser: 1,
      name: 'Admin Principal',
      email: 'admin@gym.test',
      phone: '+5355550001',
      role: 'ADMIN',
      active: true,
      registerDate: '2026-08-01',
    },
    {
      idUser: 2,
      name: 'Ana Pérez',
      email: 'ana.perez@gym.test',
      phone: '+5355550002',
      role: 'CLIENT',
      active: true,
      registerDate: '2026-10-02',
    },
    {
      idUser: 3,
      name: 'Carlos Pérez',
      email: 'carlos.perez@gym.test',
      phone: '+5355550003',
      role: 'TRAINER',
      active: true,
      registerDate: '2026-09-14',
    },
    {
      idUser: 4,
      name: 'María González',
      email: 'maria.gonzalez@gym.test',
      phone: '+5355550004',
      role: 'HEAD_TRAINER',
      active: false,
      registerDate: '2026-08-20',
    },
    {
      idUser: 5,
      name: 'Light Yagami',
      email: 'light.yagami@gym.test',
      phone: '+5355550005',
      role: 'CLIENT',
      active: true,
      registerDate: '2026-11-01',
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