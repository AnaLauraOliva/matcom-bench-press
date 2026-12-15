import { describe, expect, it, vi } from 'vitest'

import { MockTrainerProfileRepository } from '../../../infrastructure/repositories/trainer/MockTrainerProfileRepository'
import { DeactivateTrainerAccount } from './DeactivateTrainerAccount'
import { GetTrainerProfile } from './GetTrainerProfile'
import { UpdateTrainerProfile } from './UpdateTrainerProfile'

describe('Casos de uso del perfil del entrenador', () => {
  it('consulta, valida y actualiza los datos sin modificar la especialidad', async () => {
    const repository = new MockTrainerProfileRepository()

    const profile = await new GetTrainerProfile(repository).execute(6)
    expect(profile.specialty).toBe('Fuerza e hipertrofia')

    const useCase = new UpdateTrainerProfile(repository)

    await expect(
      useCase.execute(6, {
        name: '  ',
        email: 'gojo@demo.com',
        phone: '600000000',
      }),
    ).rejects.toThrow('El nombre es obligatorio')

    await expect(
      useCase.execute(6, {
        name: 'Satoru',
        email: 'correo-invalido',
        phone: '600000000',
      }),
    ).rejects.toThrow('correo electrónico no es válido')

    await expect(
      useCase.execute(6, {
        name: 'Satoru',
        email: 'gojo@demo.com',
        phone: '600000000',
        password: '123',
      }),
    ).rejects.toThrow('entre 8 y 72 caracteres')

    const updated = await useCase.execute(6, {
      name: '  Satoru Gojo  ',
      email: '  GOJO.NUEVO@DEMO.COM ',
      phone: ' 600000001 ',
    })

    expect(updated.name).toBe('Satoru Gojo')
    expect(updated.email).toBe('gojo.nuevo@demo.com')
    expect(updated.phone).toBe('600000001')
    expect(updated.specialty).toBe('Fuerza e hipertrofia')
  })

  it('delega la desactivación lógica de la cuenta', async () => {
    const repository = new MockTrainerProfileRepository()
    const spy = vi.spyOn(repository, 'deactivateAccount')

    await new DeactivateTrainerAccount(repository).execute(6)

    expect(spy).toHaveBeenCalledWith(6)
    const profile = await repository.getProfileById(6)
    expect(profile.active).toBe(false)
  })
})
