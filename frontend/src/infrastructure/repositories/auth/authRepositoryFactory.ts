import type { AuthRepository } from '../../../application/ports/AuthRepository'
import { HttpAuthRepository } from './HttpAuthRepository'
import { MockAuthRepository } from './MockAuthRepository'

/**
 * Selecciona el adaptador de autenticación según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createAuthRepository(): AuthRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockAuthRepository()
    : new HttpAuthRepository()
}
