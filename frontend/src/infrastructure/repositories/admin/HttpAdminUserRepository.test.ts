import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('../../http/apiClient', () => ({
  default: api,
  AUTH_OPT_IN_HEADER: 'X-Use-Auth',
}))

import { HttpAdminUserRepository } from './HttpAdminUserRepository'

const USERS_PAGE = {
  items: [
    {
      idUser: 1,
      name: 'Diana Martínez',
      email: 'diana.admin@gym.test',
      phone: '55501010',
      role: 'ADMIN',
      active: true,
      registerDate: '2026-01-10T00:00:00.000Z',
    },
    {
      idUser: 12,
      name: 'Ana Pérez',
      email: 'ana@example.com',
      phone: '+5355550012',
      role: 'CLIENT',
      active: true,
      registerDate: '2026-11-16T00:00:00.000Z',
    },
    {
      idUser: 6,
      name: 'Satoru Gojo',
      email: 'gojo@example.com',
      phone: '+5355550006',
      role: 'HEAD_TRAINER',
      active: true,
      registerDate: '2026-11-01T00:00:00.000Z',
    },
    {
      idUser: 7,
      name: 'Carlos Pérez',
      email: 'carlos@example.com',
      phone: null,
      role: 'TRAINER',
      active: false,
      registerDate: '2026-09-14T00:00:00.000Z',
    },
  ],
  page: 1,
  limit: 100,
  total: 4,
  totalPages: 1,
}

describe('HttpAdminUserRepository', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
    api.delete.mockReset()
    api.patch.mockReset()
  })

  it('consulta el listado unificado en /users incluyendo cuentas ADMIN y ordena por nombre', async () => {
    api.get.mockResolvedValue({ data: USERS_PAGE })

    const users = await new HttpAdminUserRepository().getAll()

    expect(api.get).toHaveBeenCalledTimes(1)
    expect(api.get).toHaveBeenCalledWith('/users', {
      params: { page: 1, limit: 100 },
    })
    expect(users.map((user) => user.name)).toEqual([
      'Ana Pérez',
      'Carlos Pérez',
      'Diana Martínez',
      'Satoru Gojo',
    ])
    expect(users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          idUser: 1,
          role: 'ADMIN',
          active: true,
          registerDate: '2026-01-10',
        }),
        expect.objectContaining({
          idUser: 12,
          role: 'CLIENT',
          registerDate: '2026-11-16',
        }),
        expect.objectContaining({
          idUser: 6,
          role: 'HEAD_TRAINER',
        }),
        expect.objectContaining({
          idUser: 7,
          role: 'TRAINER',
          phone: '',
          active: false,
        }),
      ]),
    )
  })

  it('recupera todas las páginas de /users', async () => {
    api.get.mockImplementation((url: string, config: { params: { page: number } }) => {
      if (url !== '/users') {
        return Promise.reject(new Error(`URL inesperada: ${url}`))
      }
      const page = config.params.page
      return Promise.resolve({
        data: {
          ...USERS_PAGE,
          items: page === 1 ? USERS_PAGE.items.slice(0, 2) : USERS_PAGE.items.slice(2),
          totalPages: 2,
        },
      })
    })

    const users = await new HttpAdminUserRepository().getAll()

    expect(api.get).toHaveBeenCalledWith('/users', {
      params: { page: 2, limit: 100 },
    })
    expect(users).toHaveLength(4)
  })

  it('crea un usuario enviando el opt-in de autenticación en /auth/register', async () => {
    api.post.mockResolvedValue({
      data: {
        user: {
          idUser: 21,
          name: 'Nuevo Entrenador',
          email: 'nuevo@gym.test',
          phone: '55501234',
          role: 'TRAINER',
          active: true,
          registerDate: '2026-12-15T00:00:00.000Z',
        },
      },
    })

    const created = await new HttpAdminUserRepository().createUser({
      name: 'Nuevo Entrenador',
      email: 'nuevo@gym.test',
      phone: '55501234',
      password: 'Password123!',
      role: 'TRAINER',
      specialty: 'Fuerza',
    })

    expect(api.post).toHaveBeenCalledWith(
      '/auth/register',
      {
        name: 'Nuevo Entrenador',
        email: 'nuevo@gym.test',
        phone: '55501234',
        password: 'Password123!',
        role: 'TRAINER',
        specialty: 'Fuerza',
      },
      { headers: { 'X-Use-Auth': 'true' } },
    )
    expect(created).toEqual({
      idUser: 21,
      name: 'Nuevo Entrenador',
      email: 'nuevo@gym.test',
      phone: '55501234',
      role: 'TRAINER',
      active: true,
      registerDate: '2026-12-15',
    })
  })

  it('elimina y desactiva usando los endpoints del backend', async () => {
    const repository = new HttpAdminUserRepository()

    await repository.deleteUser(12)
    await repository.deactivateUser(6)

    expect(api.delete).toHaveBeenCalledWith('/users/12')
    expect(api.patch).toHaveBeenCalledWith('/users/6/deactivate')
  })

  it('propaga el mensaje del backend cuando falla crear o desactivar', async () => {
    api.post.mockRejectedValue(
      apiError('Ya existe un usuario registrado con ese email.'),
    )
    api.patch.mockRejectedValue(
      apiError('Debe existir al menos un administrador activo.'),
    )

    await expect(
      new HttpAdminUserRepository().createUser({
        name: 'Admin',
        email: 'repetido@gym.test',
        phone: '55501111',
        password: 'Password123!',
        role: 'ADMIN',
      }),
    ).rejects.toThrow('Ya existe un usuario registrado con ese email.')

    await expect(
      new HttpAdminUserRepository().deactivateUser(4),
    ).rejects.toThrow('Debe existir al menos un administrador activo.')
  })

  it('usa un mensaje local cuando la respuesta HTTP no trae mensaje', async () => {
    api.get.mockRejectedValue(new Error('sin mensaje remoto'))

    await expect(new HttpAdminUserRepository().getAll()).rejects.toThrow(
      'sin mensaje remoto',
    )
  })
})

/** Error con la forma que `axios.isAxiosError` reconoce. */
function apiError(message: string) {
  return Object.assign(new Error('Request failed'), {
    isAxiosError: true,
    response: { data: { error: { message } } },
  })
}