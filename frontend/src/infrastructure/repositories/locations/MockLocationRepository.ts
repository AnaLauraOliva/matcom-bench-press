import type { LocationRepository } from '../../../application/ports/LocationRepository'
import type { Location } from '../../../domain/entities/Location'

/** Sedes ficticias usadas por la landing y el formulario de registro. */
const locations: Location[] = [
  { idLocation: 1, name: 'Sede Centro' },
  { idLocation: 2, name: 'Sede Norte' },
  { idLocation: 3, name: 'Sede Sur' },
]

/** Repositorio en memoria con sedes de ejemplo para trabajar sin backend. */
export class MockLocationRepository implements LocationRepository {
  async getAll(): Promise<Location[]> {
    // Copias para que quien consuma la lista no mute el estado del mock.
    return locations.map((location) => ({ ...location }))
  }
}
