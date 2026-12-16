import { describe, expect, it } from 'vitest'

import { MockLocationRepository } from '../../../infrastructure/repositories/locations/MockLocationRepository'
import {
  CreateLocation,
  DeleteLocation,
  GetManagedLocations,
  UpdateLocation,
} from './ManageLocationUseCases'

describe('Casos de uso de gestión de sedes', () => {
  it('consulta, crea, actualiza y elimina sedes con el mock', async () => {
    const repository = new MockLocationRepository()
    const getUseCase = new GetManagedLocations(repository)
    const createUseCase = new CreateLocation(repository)
    const updateUseCase = new UpdateLocation(repository)
    const deleteUseCase = new DeleteLocation(repository)

    const initial = await getUseCase.execute()
    expect(initial.length).toBeGreaterThanOrEqual(3)

    // Validación al crear
    await expect(
      createUseCase.execute({ name: '  ', address: 'Calle 1' }),
    ).rejects.toThrow('El nombre de la sede es obligatorio.')
    await expect(
      createUseCase.execute({ name: 'Sede', address: '   ' }),
    ).rejects.toThrow('La dirección de la sede es obligatoria.')

    const created = await createUseCase.execute({
      name: '  Sede Playa  ',
      address: '  Calle 1ra y 28  ',
    })
    expect(created.name).toBe('Sede Playa')
    expect(created.address).toBe('Calle 1ra y 28')
    expect(created.clientsCount).toBe(0)

    // Validación al actualizar
    await expect(
      updateUseCase.execute(created.idLocation, {}),
    ).rejects.toThrow('al menos un campo')

    const updated = await updateUseCase.execute(created.idLocation, {
      name: 'Sede Playa Actualizada',
    })
    expect(updated.name).toBe('Sede Playa Actualizada')

    // Eliminación protegida por clientes
    await expect(deleteUseCase.execute(1)).rejects.toThrow('tiene clientes aún')

    await deleteUseCase.execute(created.idLocation)
    const afterDelete = await getUseCase.execute()
    expect(
      afterDelete.some((l) => l.idLocation === created.idLocation),
    ).toBe(false)
  })

  it('valida identificadores no válidos en update y delete', async () => {
    const repository = new MockLocationRepository()
    const updateUseCase = new UpdateLocation(repository)
    const deleteUseCase = new DeleteLocation(repository)

    await expect(updateUseCase.execute(0, { name: 'Sede' })).rejects.toThrow(
      'Identificador de sede no válido',
    )
    await expect(deleteUseCase.execute(-1)).rejects.toThrow(
      'Identificador de sede no válido',
    )
  })
})