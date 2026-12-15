import { describe, expect, it } from 'vitest'
import { Login } from './Login'
import { MockAuthRepository } from '../../../infrastructure/repositories/auth/MockAuthRepository'

// Verifica la delegación del caso de uso con el repositorio mock real.
describe('Login', () => {
  it('devuelve la sesión del repositorio', async () => {
    const login = new Login(new MockAuthRepository())

    const session = await login.execute({
      email: 'admin@demo.com',
      password: 'lo-que-sea',
    })

    expect(session.token).toEqual(expect.any(String))
    expect(session.user.email).toBe('admin@demo.com')
    expect(session.user.role).toBe('ADMIN')
  })
})
