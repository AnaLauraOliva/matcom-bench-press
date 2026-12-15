import apiClient from '../../http/apiClient'
import type { AdminUserRepository } from '../../../application/ports/AdminUserRepository'
import type { AdminUser, ManagedUserRole } from '../../../domain/entities/AdminUser'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'

const PAGE_LIMIT = 100

/** Forma de una página devuelta por los listados del backend. */
type ApiPage<T> = {
  items: T[]
  page: number
  limit: number
  total: number
  totalPages: number
}

type ApiLocation = { locationId: number; name: string }

type ApiClientItem = {
  clientId: number
  name: string
  email: string | null
  phone: string | null
  active: boolean
  registerDate: string
  location?: ApiLocation | null
}

type ApiTrainerItem = {
  trainerId: number
  name: string
  email: string | null
  phone: string | null
  specialty: string
  isHeadTrainer: boolean
  active: boolean
  registerDate: string
}

function extractApiError(error: unknown, fallback: string): Error {
  return new Error(getApiErrorMessage(error, fallback))
}

/** Recupera todas las páginas de un listado paginado del backend. */
async function fetchAllPages<T>(path: string): Promise<T[]> {
  const firstPage = await apiClient.get<ApiPage<T>>(path, {
    params: { page: 1, limit: PAGE_LIMIT },
  })

  const remainingPages = await Promise.all(
    Array.from(
      { length: Math.max(0, (firstPage.data.totalPages ?? 1) - 1) },
      (_, index) =>
        apiClient
          .get<ApiPage<T>>(path, {
            params: { page: index + 2, limit: PAGE_LIMIT },
          })
          .then((response) => response.data),
    ),
  )

  return [firstPage.data, ...remainingPages].flatMap((page) => page.items)
}

function mapClient(item: ApiClientItem): AdminUser {
  return {
    idUser: item.clientId,
    name: item.name,
    email: item.email ?? '',
    phone: item.phone ?? '',
    role: 'CLIENT',
    active: item.active,
    registerDate: item.registerDate.slice(0, 10),
    detail: item.location?.name ?? '',
  }
}

function mapTrainer(item: ApiTrainerItem): AdminUser {
  const role: ManagedUserRole = item.isHeadTrainer ? 'HEAD_TRAINER' : 'TRAINER'

  return {
    idUser: item.trainerId,
    name: item.name,
    email: item.email ?? '',
    phone: item.phone ?? '',
    role,
    active: item.active,
    registerDate: item.registerDate.slice(0, 10),
    detail: item.specialty,
  }
}

/**
 * Adaptador HTTP del panel de administración.
 *
 * Combina los listados reales de clientes y entrenadores porque el backend
 * aún no ofrece `GET /api/users`; las acciones usan `DELETE /api/users/:id` y
 * `PATCH /api/users/:id/deactivate`.
 */
export class HttpAdminUserRepository implements AdminUserRepository {
  async getAll(): Promise<AdminUser[]> {
    try {
      const [clients, trainers] = await Promise.all([
        fetchAllPages<ApiClientItem>('/clients'),
        fetchAllPages<ApiTrainerItem>('/trainers'),
      ])

      return [...clients.map(mapClient), ...trainers.map(mapTrainer)].sort(
        (left, right) => left.name.localeCompare(right.name, 'es'),
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de usuarios.')
    }
  }

  async deleteUser(idUser: number): Promise<void> {
    try {
      await apiClient.delete(`/users/${idUser}`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo eliminar el usuario.')
    }
  }

  async deactivateUser(idUser: number): Promise<void> {
    try {
      await apiClient.patch(`/users/${idUser}/deactivate`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo desactivar el usuario.')
    }
  }
}
