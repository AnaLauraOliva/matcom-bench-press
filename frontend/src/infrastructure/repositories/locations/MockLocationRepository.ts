import type { LocationRepository } from '../../../application/ports/LocationRepository'
import type {
  CreateLocationInput,
  Location,
  ManagedLocation,
  UpdateLocationInput,
} from '../../../domain/entities/Location'

/** Sedes iniciales para trabajar sin backend. */
const initialLocations: ManagedLocation[] = [
  {
    idLocation: 1,
    name: 'Sede Centro',
    address: 'Calle 23, esquina a L, Plaza',
    clientsCount: 2,
  },
  {
    idLocation: 2,
    name: 'Sede Norte',
    address: 'Avenida 5ta entre 84 y 86, Miramar',
    clientsCount: 1,
  },
  {
    idLocation: 3,
    name: 'Sede Sur',
    address: 'Calzada de 10 de Octubre y Lacret',
    clientsCount: 0,
  },
]

/** Repositorio en memoria con sedes de ejemplo para trabajar sin backend. */
export class MockLocationRepository implements LocationRepository {
  private locations: ManagedLocation[] = initialLocations.map((l) => ({ ...l }))

  async getAll(): Promise<Location[]> {
    return this.locations.map(({ idLocation, name }) => ({ idLocation, name }))
  }

  async getManagedLocations(search?: string): Promise<ManagedLocation[]> {
    const term = search?.trim().toLocaleLowerCase()
    const filtered = term
      ? this.locations.filter(
          (l) =>
            l.name.toLocaleLowerCase().includes(term) ||
            l.address.toLocaleLowerCase().includes(term),
        )
      : this.locations

    return filtered.map((l) => ({ ...l }))
  }

  async createLocation(input: CreateLocationInput): Promise<ManagedLocation> {
    const name = input.name.trim()
    const address = input.address.trim()

    if (
      this.locations.some(
        (l) => l.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      throw new Error('Una sede con el mismo nombre ya fue registrada.')
    }

    const created: ManagedLocation = {
      idLocation: Math.max(0, ...this.locations.map((l) => l.idLocation)) + 1,
      name,
      address,
      clientsCount: 0,
    }
    this.locations = [...this.locations, created]
    return { ...created }
  }

  async updateLocation(
    idLocation: number,
    input: UpdateLocationInput,
  ): Promise<ManagedLocation> {
    const target = this.locations.find((l) => l.idLocation === idLocation)
    if (!target) {
      throw new Error(`La sede con el ID ${idLocation} no fue encontrada.`)
    }

    if (
      input.name &&
      this.locations.some(
        (l) =>
          l.idLocation !== idLocation &&
          l.name.toLocaleLowerCase() === input.name?.trim().toLocaleLowerCase(),
      )
    ) {
      throw new Error('Una sede con el mismo nombre ya fue registrada.')
    }

    const updated: ManagedLocation = {
      ...target,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.address !== undefined ? { address: input.address.trim() } : {}),
    }

    this.locations = this.locations.map((l) =>
      l.idLocation === idLocation ? updated : l,
    )
    return { ...updated }
  }

  async deleteLocation(idLocation: number): Promise<void> {
    const target = this.locations.find((l) => l.idLocation === idLocation)
    if (!target) {
      throw new Error(`La sede con el ID ${idLocation} no fue encontrada.`)
    }

    if (target.clientsCount > 0) {
      throw new Error(
        `La sede con id ${idLocation} tiene clientes aún, resuelve los conflictos y vuelve a intentar.`,
      )
    }

    this.locations = this.locations.filter((l) => l.idLocation !== idLocation)
  }
}