/** Roles que el administrador puede listar y gestionar desde el panel. */
export type ManagedUserRole = 'CLIENT' | 'TRAINER' | 'HEAD_TRAINER'

/**
 * Usuario mostrado en el panel de administración.
 *
 * El backend todavía no expone un listado unificado de usuarios, por lo que
 * este tipo se construye combinando `GET /api/clients` y `GET /api/trainers`.
 * Las cuentas `ADMIN` no aparecen hasta que exista ese endpoint.
 */
export type AdminUser = {
  idUser: number
  name: string
  email: string
  phone: string
  role: ManagedUserRole
  active: boolean
  registerDate: string
  /** Sede del cliente o especialidad del entrenador. */
  detail: string
}
