import type { ClientRepository } from '../../../application/ports/ClientRepository'
import { HttpClientRepository } from './HttpClientRepository'
import { MockClientRepository } from './MockClientRepository'

/**
 * Selecciona el adaptador del módulo de cliente según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend real.
 */
export function createClientRepository(): ClientRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockClientRepository()
    : new HttpClientRepository()
}