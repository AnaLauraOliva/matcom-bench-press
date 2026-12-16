import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('../../http/apiClient', () => ({ default: api }))

import { HttpLocationRepository } from './HttpLocationRepository'

describe('HttpLocationRepository', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
    api.patch.mockReset()
    api.delete.mockReset()
  })

  it('obtiene el listado simple desde /locations', async () => {
    api.get.mockResolvedValue({
      data: {
        locations: [{ idLocation: 1, name: 'Sede Centro' }],
      },
    })

    const locations = await new HttpLocationRepository().getAll()

    expect(api.get).toHaveBeenCalledWith('/locations')
    expect(locations).toEqual([{ idLocation: 1, name: 'Sede Centro' }])
  })

  it('obtiene las sedes gestionables desde /locations/manage', async () => {
    api.get.mockResolvedValue({
      data: {
        items: [
          {
            idLocation: 1,
            name: 'Sede Centro',
            address: 'Calle 23',
            clientsCount: 4,
          },
        ],
        page: 1,
        limit: 100,
        total: 1,
        totalPages: 1,
      },
    })

    const locations = await new HttpLocationRepository().getManagedLocations('centro')

    expect(api.get).toHaveBeenCalledWith('/locations/manage', {
      params: {
        page: 1,
        limit: 100,
        sortBy: 'name',
        sortOrder: 'asc',
        search: 'centro',
      },
    })
    expect(locations).toEqual([
      { idLocation: 1, name: 'Sede Centro', address: 'Calle 23', clientsCount: 4 },
    ])
  })

  it('crea, actualiza y elimina sedes usando los endpoints reales', async () => {
    const repository = new HttpLocationRepository()

    api.post.mockResolvedValue({
      data: {
        location: {
          idLocation: 3,
          name: 'Sede Oeste',
          address: 'Calle 10',
          clientsCount: 0,
        },
      },
    })
    api.patch.mockResolvedValue({
      data: {
        location: {
          idLocation: 3,
          name: 'Sede Oeste Actualizada',
          address: 'Calle 10',
          clientsCount: 0,
        },
      },
    })
    api.delete.mockResolvedValue({ data: {} })

    const created = await repository.createLocation({
      name: '  Sede Oeste ',
      address: '  Calle 10 ',
    })
    expect(api.post).toHaveBeenCalledWith('/locations/manage', {
      name: 'Sede Oeste',
      address: 'Calle 10',
    })
    expect(created.idLocation).toBe(3)

    const updated = await repository.updateLocation(3, {
      name: 'Sede Oeste Actualizada',
    })
    expect(api.patch).toHaveBeenCalledWith('/locations/manage/3', {
      name: 'Sede Oeste Actualizada',
    })
    expect(updated.name).toBe('Sede Oeste Actualizada')

    await repository.deleteLocation(3)
    expect(api.delete).toHaveBeenCalledWith('/locations/manage/3')
  })

  it('propaga el mensaje de error cuando falla la creación o eliminación', async () => {
    api.delete.mockRejectedValue(
      Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: {
          data: {
            error: {
              message:
                'La sede con id 2 tiene clientes aún, resuelve los conflictos y vuelve a intentar.',
            },
          },
        },
      }),
    )

    await expect(new HttpLocationRepository().deleteLocation(2)).rejects.toThrow(
      'La sede con id 2 tiene clientes aún',
    )
  })
})