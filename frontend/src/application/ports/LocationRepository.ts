import type { Location } from '../../domain/entities/Location'

/** Contrato de consulta de sedes del gimnasio. */
export interface LocationRepository {
  getAll(): Promise<Location[]>
}