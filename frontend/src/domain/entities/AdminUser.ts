import type { UserRole } from '../../application/dtos/auth'
import type { ClientGender } from './ClientProfile'

/** Roles que el administrador puede listar y gestionar desde el panel. */
export type ManagedUserRole = UserRole

/**
 * Usuario mostrado en el panel de administración.
 *
 * Se obtiene desde `GET /api/users`, incluyendo administradores, clientes,
 * entrenadores y jefes de sala. `detail` queda opcional para mocks o datos
 * heredados.
 */
export type AdminUser = {
  idUser: number
  name: string
  email: string
  phone: string
  role: ManagedUserRole
  active: boolean
  registerDate: string
  /** Sede del cliente o especialidad del entrenador si el origen la aporta. */
  detail?: string
}

type CreateAdminUserBase = {
  name: string
  email: string
  phone: string
  password: string
}

/** Datos requeridos por `POST /api/auth/register` según el rol elegido por el admin. */
export type CreateAdminUserInput =
  | (CreateAdminUserBase & {
      role: 'ADMIN'
    })
  | (CreateAdminUserBase & {
      role: 'TRAINER' | 'HEAD_TRAINER'
      specialty: string
    })
  | (CreateAdminUserBase & {
      role: 'CLIENT'
      age: number
      gender: ClientGender
      idLocation: number
    })