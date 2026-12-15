import type { LocationRepository } from '../../../application/ports/LocationRepository'
import { HttpLocationRepository } from './HttpLocationRepository'
import { MockLocationRepository } from './MockLocationRepository'

/**
 * Selecciona el adaptador de sedes según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createLocationRepository(): LocationRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockLocationRepository()
    : new HttpLocationRepository()
}
