import { describe, expect, it } from 'vitest'
import { GetLocations } from './GetLocations'
import { MockLocationRepository } from '../../../infrastructure/repositories/locations/MockLocationRepository'

// Verifica que el caso de uso devuelve las sedes del repositorio.
describe('GetLocations', () => {
  it('devuelve las sedes del repositorio', async () => {
    const getLocations = new GetLocations(new MockLocationRepository())

    const locations = await getLocations.execute()

    expect(locations.length).toBeGreaterThan(0)
    expect(locations[0]).toMatchObject({
      idLocation: expect.any(Number),
      name: expect.any(String),
    })
  })
})
