import apiClient, { AUTH_OPT_IN_HEADER } from '../../http/apiClient'
import type { AdminUserRepository } from '../../../application/ports/AdminUserRepository'
import type {
  AdminUser,
  CreateAdminUserInput,
  ManagedUserRole,
} from '../../../domain/entities/AdminUser'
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

type ApiUserItem = {
  idUser: number
  name: string
  email: string
  phone: string | null
  role: ManagedUserRole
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

function mapUser(item: ApiUserItem): AdminUser {
  return {
    idUser: item.idUser,
    name: item.name,
    email: item.email ?? '',
    phone: item.phone ?? '',
    role: item.role,
    active: item.active,
    registerDate: item.registerDate.slice(0, 10),
  }
}

/**
 * Adaptador HTTP del panel de administración.
 *
 * Consume `GET /api/users`, `POST /api/auth/register` (con sesión de admin),
 * `DELETE /api/users/:id` y `PATCH /api/users/:id/deactivate`.
 */
export class HttpAdminUserRepository implements AdminUserRepository {
  async getAll(): Promise<AdminUser[]> {
    try {
      const users = await fetchAllPages<ApiUserItem>('/users')

      return users
        .map(mapUser)
        .sort((left, right) => left.name.localeCompare(right.name, 'es'))
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de usuarios.')
    }
  }

  async createUser(input: CreateAdminUserInput): Promise<AdminUser> {
    try {
      const response = await apiClient.post<{ user: ApiUserItem }>(
        '/auth/register',
        input,
        { headers: { [AUTH_OPT_IN_HEADER]: 'true' } },
      )

      return mapUser(response.data.user)
    } catch (error) {
      throw extractApiError(error, 'No se pudo crear el usuario.')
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