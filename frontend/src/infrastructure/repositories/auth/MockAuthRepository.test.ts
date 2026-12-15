import { describe, expect, it } from 'vitest'
import { MockAuthRepository } from './MockAuthRepository'

/*
 * Caracteriza las reglas del mock: el correo demo decide el rol y cualquier
 * contraseña es válida. Sirve también como contrato del modo sin backend.
 */
describe('MockAuthRepository', () => {
  // Correos de demostración que también usa la app en modo mock.
  it.each([
    ['cliente@demo.com', 'CLIENT'],
    ['entrenador@demo.com', 'TRAINER'],
    ['jefe@demo.com', 'HEAD_TRAINER'],
    ['admin@demo.com', 'ADMIN'],
  ] as const)('inicia sesión con %s como %s', async (email, role) => {
    const session = await new MockAuthRepository().login({
      email,
      password: 'cualquiera',
    })

    expect(session.token).toEqual(expect.any(String))
    expect(session.user.email).toBe(email)
    expect(session.user.role).toBe(role)
  })

  it('acepta cualquier contraseña y correo desconocido como CLIENT', async () => {
    const session = await new MockAuthRepository().login({
      email: 'persona@ejemplo.com',
      password: 'lo-que-sea',
    })

    expect(session.user.role).toBe('CLIENT')
  })

  it('permite iniciar sesión con el usuario registrado', async () => {
    const repository = new MockAuthRepository()

    await repository.register({
      name: 'Ana Demo',
      email: 'ana@ejemplo.com',
      phone: '600000000',
      password: 'secreta1!',
      role: 'CLIENT',
      age: 30,
      gender: 'FEMENINO',
      idLocation: 1,
    })

    const session = await repository.login({
      email: 'ana@ejemplo.com',
      password: 'otra-cosa',
    })

    expect(session.user.name).toBe('Ana Demo')
    expect(session.user.email).toBe('ana@ejemplo.com')
    expect(session.user.role).toBe('CLIENT')
  })
})
