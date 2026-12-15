import type { UserRole } from '../../application/dtos/auth'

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