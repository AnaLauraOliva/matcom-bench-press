import { describe, expect, it } from 'vitest'
import { RegisterClient } from './RegisterClient'
import { MockAuthRepository } from '../../../infrastructure/repositories/auth/MockAuthRepository'

// Verifica que el caso de uso registra con los datos del formulario.
describe('RegisterClient', () => {
  it('registra el cliente a través del repositorio', async () => {
    const registerClient = new RegisterClient(new MockAuthRepository())

    const response = await registerClient.execute({
      name: 'Ana Demo',
      email: 'ana@ejemplo.com',
      phone: '600000000',
      password: 'secreta1!',
      role: 'CLIENT',
      age: 30,
      gender: 'FEMENINO',
      idLocation: 1,
    })

    expect(response.user).toMatchObject({
      name: 'Ana Demo',
      email: 'ana@ejemplo.com',
      role: 'CLIENT',
    })
  })
})
