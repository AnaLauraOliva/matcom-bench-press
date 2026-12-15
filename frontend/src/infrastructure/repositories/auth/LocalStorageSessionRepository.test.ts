import { afterEach, describe, expect, it } from 'vitest'

import type { AuthSession } from '../../../application/dtos/auth'
import {
  AUTH_SESSION_KEY,
  LocalStorageSessionRepository,
} from './LocalStorageSessionRepository'

const SESSION: AuthSession = {
  token: 'token-123',
  user: {
    idUser: 6,
    name: 'Satoru Gojo',
    email: 'gojo@demo.com',
    phone: '600000000',
    role: 'TRAINER',
    active: true,
    registerDate: '2026-01-01T00:00:00.000Z',
  },
}

afterEach(() => localStorage.clear())

describe('LocalStorageSessionRepository', () => {
  it('devuelve la sesión guardada', () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    expect(new LocalStorageSessionRepository().getSession()).toEqual(SESSION)
  })

  it('descarta y limpia una sesión incompleta', () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ token: 'x', user: {} }))

    expect(new LocalStorageSessionRepository().getSession()).toBeNull()
    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull()
  })

  it('descarta un rol que la aplicación no conoce', () => {
    localStorage.setItem(
      AUTH_SESSION_KEY,
      JSON.stringify({ ...SESSION, user: { ...SESSION.user, role: 'ROOT' } }),
    )

    expect(new LocalStorageSessionRepository().getSession()).toBeNull()
  })
})
