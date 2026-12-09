import { describe, expect, it } from 'vitest'
import { MockLocationRepository } from './MockLocationRepository'

describe('MockLocationRepository', () => {
  it('devuelve sedes con la forma esperada', async () => {
    const locations = await new MockLocationRepository().getAll()

    expect(locations.length).toBeGreaterThan(0)
    for (const location of locations) {
      expect(location.idLocation).toEqual(expect.any(Number))
      expect(location.name).toEqual(expect.any(String))
    }
  })

  // Los consumidores podrían mutar la lista; el mock debe aislarse.
  it('entrega copias para no exponer el estado interno', async () => {
    const repository = new MockLocationRepository()

    const first = await repository.getAll()
    first[0].name = 'Modificada'

    const second = await repository.getAll()
    expect(second[0].name).not.toBe('Modificada')
  })
})
