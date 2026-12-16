import type {
  CreateLocationInput,
  Location,
  ManagedLocation,
  UpdateLocationInput,
} from '../../domain/entities/Location'

/** Contrato de acceso y gestión de sedes del gimnasio. */
export interface LocationRepository {
  /** Catálogo público simple de sedes (para selectores de registro y perfil). */
  getAll(): Promise<Location[]>

  /** Listado administrativo de sedes con dirección y cantidad de clientes. */
  getManagedLocations(search?: string): Promise<ManagedLocation[]>

  /** Registra una nueva sede. */
  createLocation(input: CreateLocationInput): Promise<ManagedLocation>

  /** Actualiza nombre y/o dirección de una sede. */
  updateLocation(
    idLocation: number,
    input: UpdateLocationInput,
  ): Promise<ManagedLocation>

  /** Elimina una sede si no tiene clientes asignados. */
  deleteLocation(idLocation: number): Promise<void>
}