import type {
  CreateLocationInput,
  ManagedLocation,
  UpdateLocationInput,
} from '../../../domain/entities/Location'
import type { LocationRepository } from '../../ports/LocationRepository'

/** Consulta el listado administrativo de sedes con dirección y clientes asociados. */
export class GetManagedLocations {
  private readonly repository: LocationRepository

  constructor(repository: LocationRepository) {
    this.repository = repository
  }

  execute(search?: string): Promise<ManagedLocation[]> {
    return this.repository.getManagedLocations(search)
  }
}

/** Registra una sede nueva validando nombre y dirección obligatorios. */
export class CreateLocation {
  private readonly repository: LocationRepository

  constructor(repository: LocationRepository) {
    this.repository = repository
  }

  execute(input: CreateLocationInput): Promise<ManagedLocation> {
    const name = input.name.trim()
    const address = input.address.trim()

    if (!name) {
      return Promise.reject(new Error('El nombre de la sede es obligatorio.'))
    }
    if (name.length > 100) {
      return Promise.reject(
        new Error('El nombre de la sede no puede superar los 100 caracteres.'),
      )
    }
    if (!address) {
      return Promise.reject(new Error('La dirección de la sede es obligatoria.'))
    }
    if (address.length > 200) {
      return Promise.reject(
        new Error('La dirección no puede superar los 200 caracteres.'),
      )
    }

    return this.repository.createLocation({ name, address })
  }
}

/** Actualiza nombre y/o dirección de una sede existente. */
export class UpdateLocation {
  private readonly repository: LocationRepository

  constructor(repository: LocationRepository) {
    this.repository = repository
  }

  execute(
    idLocation: number,
    input: UpdateLocationInput,
  ): Promise<ManagedLocation> {
    if (!Number.isInteger(idLocation) || idLocation <= 0) {
      return Promise.reject(new Error('Identificador de sede no válido.'))
    }

    const payload: UpdateLocationInput = {}
    if (input.name !== undefined) {
      const name = input.name.trim()
      if (!name) {
        return Promise.reject(new Error('El nombre de la sede no puede estar vacío.'))
      }
      if (name.length > 100) {
        return Promise.reject(
          new Error('El nombre de la sede no puede superar los 100 caracteres.'),
        )
      }
      payload.name = name
    }

    if (input.address !== undefined) {
      const address = input.address.trim()
      if (!address) {
        return Promise.reject(
          new Error('La dirección de la sede no puede estar vacía.'),
        )
      }
      if (address.length > 200) {
        return Promise.reject(
          new Error('La dirección no puede superar los 200 caracteres.'),
        )
      }
      payload.address = address
    }

    if (Object.keys(payload).length === 0) {
      return Promise.reject(
        new Error('Debes enviar al menos un campo para actualizar.'),
      )
    }

    return this.repository.updateLocation(idLocation, payload)
  }
}

/** Elimina una sede del sistema. */
export class DeleteLocation {
  private readonly repository: LocationRepository

  constructor(repository: LocationRepository) {
    this.repository = repository
  }

  execute(idLocation: number): Promise<void> {
    if (!Number.isInteger(idLocation) || idLocation <= 0) {
      return Promise.reject(new Error('Identificador de sede no válido.'))
    }
    return this.repository.deleteLocation(idLocation)
  }
}