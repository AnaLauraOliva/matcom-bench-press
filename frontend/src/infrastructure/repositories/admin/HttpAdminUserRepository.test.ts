import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  delete: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('../../http/apiClient', () => ({ default: api }))

import { HttpAdminUserRepository } from './HttpAdminUserRepository'

const CLIENTS_PAGE = {
  items: [
    {
      clientId: 12,
      name: 'Ana Pérez',
      email: 'ana@example.com',
      phone: '+5355550012',
      active: true,
      registerDate: '2026-11-16T00:00:00.000Z',
      location: { locationId: 1, name: 'Sede Centro' },
    },
    {
      clientId: 13,
      name: 'Zoe Last',
      email: null,
      phone: null,
      active: false,
      registerDate: '2026-10-01T00:00:00.000Z',
      location: null,
    },
  ],
  page: 1,
  limit: 100,
  total: 2,
  totalPages: 1,
}

const TRAINERS_PAGE = {
  items: [
    {
      trainerId: 6,
      name: 'Satoru Gojo',
      email: 'gojo@example.com',
      phone: '+5355550006',
      specialty: 'Fuerza e hipertrofia',
      isHeadTrainer: true,
      active: true,
      registerDate: '2026-11-01T00:00:00.000Z',
    },
    {
      trainerId: 7,
      name: 'Carlos Pérez',
      email: 'carlos@example.com',
      phone: '+5355550007',
      specialty: 'Resistencia',
      isHeadTrainer: false,
      active: true,
      registerDate: '2026-09-14T00:00:00.000Z',
    },
  ],
  page: 1,
  limit: 100,
  total: 2,
  totalPages: 1,
}

describe('HttpAdminUserRepository', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.delete.mockReset()
    api.patch.mockReset()
  })

  it('combina y ordena clientes y entrenadores de los endpoints reales', async () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/clients') return Promise.resolve({ data: CLIENTS_PAGE })
      if (url === '/trainers') return Promise.resolve({ data: TRAINERS_PAGE })
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const users = await new HttpAdminUserRepository().getAll()

    expect(api.get).toHaveBeenCalledWith('/clients', {
      params: { page: 1, limit: 100 },
    })
    expect(api.get).toHaveBeenCalledWith('/trainers', {
      params: { page: 1, limit: 100 },
    })
    expect(users.map((user) => user.name)).toEqual([
      'Ana Pérez',
      'Carlos Pérez',
      'Satoru Gojo',
      'Zoe Last',
    ])
    expect(users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          idUser: 12,
          role: 'CLIENT',
          detail: 'Sede Centro',
          registerDate: '2026-11-16',
        }),
        expect.objectContaining({
          idUser: 6,
          role: 'HEAD_TRAINER',
          detail: 'Fuerza e hipertrofia',
        }),
        expect.objectContaining({ idUser: 7, role: 'TRAINER' }),
        expect.objectContaining({
          idUser: 13,
          role: 'CLIENT',
          email: '',
          phone: '',
          detail: '',
          active: false,
        }),
      ]),
    )
  })

  it('recupera todas las páginas de ambos listados', async () => {
    api.get.mockImplementation((url: string, config: { params: { page: number } }) => {
      const page = config.params.page
      if (url === '/clients') {
        return Promise.resolve({
          data: {
            ...CLIENTS_PAGE,
            items: page === 1 ? [CLIENTS_PAGE.items[0]] : [CLIENTS_PAGE.items[1]],
            totalPages: 2,
          },
        })
      }
      if (url === '/trainers') return Promise.resolve({ data: TRAINERS_PAGE })
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const users = await new HttpAdminUserRepository().getAll()

    expect(api.get).toHaveBeenCalledWith('/clients', {
      params: { page: 2, limit: 100 },
    })
    expect(users).toHaveLength(4)
  })

  it('elimina y desactiva usando los endpoints del backend', async () => {
    const repository = new HttpAdminUserRepository()

    await repository.deleteUser(12)
    await repository.deactivateUser(6)

    expect(api.delete).toHaveBeenCalledWith('/users/12')
    expect(api.patch).toHaveBeenCalledWith('/users/6/deactivate')
  })

  it('propaga el mensaje del backend cuando falla una acción', async () => {
    api.patch.mockRejectedValue(
      apiError('Debe existir al menos un administrador activo.'),
    )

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
