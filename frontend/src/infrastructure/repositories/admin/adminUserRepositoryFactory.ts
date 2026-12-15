import type { AdminUserRepository } from '../../../application/ports/AdminUserRepository'
import { HttpAdminUserRepository } from './HttpAdminUserRepository'
import { MockAdminUserRepository } from './MockAdminUserRepository'

/**
 * Selecciona el adaptador del módulo de administración según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend real.
 */
export function createAdminUserRepository(): AdminUserRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockAdminUserRepository()
    : new HttpAdminUserRepository()
}
