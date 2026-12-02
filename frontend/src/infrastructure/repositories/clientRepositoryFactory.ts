import type { ClientRepository } from '../../application/ports/ClientRepository'
import { HttpClientRepository } from './HttpClientRepository'
import { MockClientRepository } from './MockClientRepository'

/**
 * Selecciona el adaptador del módulo de cliente según la configuración de entorno.
 * Usa MockClientRepository por defecto en desarrollo local salvo que VITE_USE_MOCK sea 'false'.
 */
export function createClientRepository(): ClientRepository {
  return import.meta.env.VITE_USE_MOCK === 'false'
    ? new HttpClientRepository()
    : new MockClientRepository()
}