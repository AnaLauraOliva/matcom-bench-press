import type { LocationRepository } from '../../ports/LocationRepository'
import type { Location } from '../../../domain/entities/Location'

/** Caso de uso: obtener las sedes disponibles para el registro. */
export class GetLocations {
  private readonly locationRepository: LocationRepository

  constructor(locationRepository: LocationRepository) {
    this.locationRepository = locationRepository
  }

  execute(): Promise<Location[]> {
    return this.locationRepository.getAll()
  }
}