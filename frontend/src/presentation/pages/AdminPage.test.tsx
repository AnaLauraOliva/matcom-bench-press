import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AuthSession } from '../../application/dtos/auth'
import type { SessionRepository } from '../../application/ports/SessionRepository'
import { AUTH_SESSION_KEY } from '../../infrastructure/repositories/auth/LocalStorageSessionRepository'
import { AuthSessionProvider } from '../contexts/AuthSessionContext'

const SESSION: AuthSession = {
  token: 'token-admin',
  user: {
    idUser: 1,
    name: 'Admin Principal',
    email: 'admin@gym.test',
    phone: '+5355550001',
    role: 'ADMIN',
    active: true,
    registerDate: '2026-01-01T00:00:00.000Z',
  },
}

const clearSession = vi.fn()

function sessionRepository(): SessionRepository {
  return {
    getSession: () => SESSION,
    saveSession: () => {},
    clearSession,
  }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  clearSession.mockClear()
  vi.unstubAllEnvs()
})

describe('AdminPage', () => {
  it('muestra la navegación lateral, la gestión de usuarios y permite cerrar sesión', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    const { default: AdminPage } = await import('./AdminPage')

    render(
      <AuthSessionProvider sessionRepository={sessionRepository()}>
        <AdminPage />
      </AuthSessionProvider>,
    )

    expect(screen.getByText('Admin Principal')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Usuarios' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Gestión de usuarios' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(clearSession).toHaveBeenCalledTimes(1)
  })

  it('abre la sección de rutinas duplicadas desde la barra lateral', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    const { default: AdminPage } = await import('./AdminPage')

    render(
      <AuthSessionProvider sessionRepository={sessionRepository()}>
        <AdminPage />
      </AuthSessionProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rutinas duplicadas' }))

    expect(
      screen.getByText(/Se agrupan las rutinas con el mismo nombre/),
    ).toBeInTheDocument()
  })

  it('abre la sección de ejercicios duplicados desde la barra lateral', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    const { default: AdminPage } = await import('./AdminPage')

    render(
      <AuthSessionProvider sessionRepository={sessionRepository()}>
        <AdminPage />
      </AuthSessionProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Ejercicios duplicados' }))

    expect(
      screen.getByText(/Se muestran todos los ejercicios del banco/),
    ).toBeInTheDocument()
    expect(await screen.findByText('Mismo nombre')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Dominadas' }),
    ).toBeInTheDocument()
  })

  it('abre la sección de programas desde la barra lateral', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    const { default: AdminPage } = await import('./AdminPage')

    render(
      <AuthSessionProvider sessionRepository={sessionRepository()}>
        <AdminPage />
      </AuthSessionProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Programas' }))

    expect(
      screen.getByRole('heading', { name: 'Gestión de programas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Programas de entrenamiento' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Solicitudes pendientes' }),
    ).toBeInTheDocument()
  })

  it('abre la sección de reportes desde la barra lateral', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(SESSION))

    const { default: AdminPage } = await import('./AdminPage')

    render(
      <AuthSessionProvider sessionRepository={sessionRepository()}>
        <AdminPage />
      </AuthSessionProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Reportes' }))

    expect(
      screen.getByRole('heading', { name: 'Reportes globales' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Progreso por cliente'),
    ).toBeInTheDocument()
  })
})