import apiClient from '../../http/apiClient'
import type { LocationRepository } from '../../../application/ports/LocationRepository'
import type {
  CreateLocationInput,
  Location,
  ManagedLocation,
  UpdateLocationInput,
} from '../../../domain/entities/Location'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'

const PAGE_LIMIT = 100

type ApiPage<T> = {
  items: T[]
  page: number
  limit: number
  total: number
  totalPages: number
}

function extractApiError(error: unknown, fallback: string): Error {
  return new Error(getApiErrorMessage(error, fallback))
}

/** Adaptador HTTP del listado y gestión de sedes. */
export class HttpLocationRepository implements LocationRepository {
  async getAll(): Promise<Location[]> {
    try {
      const response = await apiClient.get<{ locations: Location[] }>('/locations')
      return response.data.locations
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar las sedes.')
    }
  }

  async getManagedLocations(search?: string): Promise<ManagedLocation[]> {
    try {
      const trimmedSearch = search?.trim()
      const params: Record<string, string | number> = {
        page: 1,
        limit: PAGE_LIMIT,
        sortBy: 'name',
        sortOrder: 'asc',
      }
      if (trimmedSearch) params.search = trimmedSearch

      const firstPage = await apiClient
        .get<ApiPage<ManagedLocation>>('/locations/manage', { params })
        .then((res) => res.data)

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) =>
            apiClient
              .get<ApiPage<ManagedLocation>>('/locations/manage', {
                params: { ...params, page: index + 2 },
              })
              .then((res) => res.data),
        ),
      )

      return [firstPage, ...remainingPages].flatMap((page) => page.items)
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de sedes.')
    }
  }

  async createLocation(input: CreateLocationInput): Promise<ManagedLocation> {
    try {
      const response = await apiClient.post<{ location: ManagedLocation }>(
        '/locations/manage',
        {
          name: input.name.trim(),
          address: input.address.trim(),
        },
      )
      return response.data.location
    } catch (error) {
      throw extractApiError(error, 'No se pudo crear la sede.')
    }
  }

  async updateLocation(
    idLocation: number,
    input: UpdateLocationInput,
  ): Promise<ManagedLocation> {
    try {
      const payload: Record<string, string> = {}
      if (input.name !== undefined) payload.name = input.name.trim()
      if (input.address !== undefined) payload.address = input.address.trim()

      const response = await apiClient.patch<{ location: ManagedLocation }>(
        `/locations/manage/${idLocation}`,
        payload,
      )
      return response.data.location
    } catch (error) {
      throw extractApiError(error, 'No se pudo actualizar la sede.')
    }
  }

  async deleteLocation(idLocation: number): Promise<void> {
    try {
      await apiClient.delete(`/locations/manage/${idLocation}`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo eliminar la sede.')
    }
  }
}