import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { UNAUTHORIZED_EVENT } from '../../application/events/authEvents'
import type { AuthSession } from '../../application/dtos/auth'
import { AUTH_SESSION_KEY } from '../repositories/auth/LocalStorageSessionRepository'

import apiClient, { AUTH_OPT_IN_HEADER } from './apiClient'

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

/** Adaptador que responde con el estado indicado y expone la petición enviada. */
function adapterWith(
  status: number,
  onConfig?: (config: InternalAxiosRequestConfig) => void,
) {
  return async (config: InternalAxiosRequestConfig) => {
    onConfig?.(config)

    const response = {
      data: null,
      status,
      statusText: String(status),
      headers: {},
      config,
    }

    // axios solo aplica validateStatus en sus adaptadores internos: uno propio
    // debe rechazar los estados de error para que corran los interceptor.
    if (status >= 400) {
      throw Object.assign(new Error(`HTTP ${status}`), { config, response })
    }

    return response
  }
}

function listenToUnauthorized() {
  const onUnauthorized = vi.fn()

  window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)

  return {
    onUnauthorized,
    stop: () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized),
  }
}

afterEach(() => {
  localStorage.clear()
})

describe('apiClient', () => {
  it('adjunta el token de la sesión guardada', async () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))
    let authorization: unknown

    await apiClient.get('/routines', {
      adapter: adapterWith(200, (config) => {
        authorization = config.headers.Authorization
      }),
    })

    expect(authorization).toBe(`Bearer ${SESSION.token}`)
  })

  it('no adjunta el token en el registro público', async () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))
    let authorization: unknown

    await apiClient.post('/auth/register', {}, {
      adapter: adapterWith(201, (config) => {
        authorization = config.headers.Authorization
      }),
    })

    expect(authorization).toBeUndefined()
  })

  it('adjunta el token en /auth/register cuando se indica la cabecera de opt-in y la elimina', async () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))
    let authorization: unknown
    let optInHeader: unknown

    await apiClient.post(
      '/auth/register',
      {},
      {
        headers: { [AUTH_OPT_IN_HEADER]: 'true' },
        adapter: adapterWith(201, (config) => {
          authorization = config.headers.Authorization
          optInHeader = config.headers[AUTH_OPT_IN_HEADER]
        }),
      },
    )

    expect(authorization).toBe(`Bearer ${SESSION.token}`)
    expect(optInHeader).toBeUndefined()
  })

  it('ante un 401 limpia la sesión y avisa a la aplicación', async () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))
    const { onUnauthorized, stop } = listenToUnauthorized()

    await expect(
      apiClient.get('/routines', { adapter: adapterWith(401) }),
    ).rejects.toBeDefined()

    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)

    stop()
  })

  it('no invalida la sesión cuando el 401 viene del login', async () => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))
    const { onUnauthorized, stop } = listenToUnauthorized()

    await expect(
      apiClient.post('/auth/login', {}, { adapter: adapterWith(401) }),
    ).rejects.toBeDefined()

    expect(localStorage.getItem(AUTH_SESSION_KEY)).not.toBeNull()
    expect(onUnauthorized).not.toHaveBeenCalled()

    stop()
  })
})