import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AuthSession } from '../../application/dtos/auth'
import type { SessionRepository } from '../../application/ports/SessionRepository'
import { AUTH_SESSION_KEY } from '../../infrastructure/repositories/LocalStorageSessionRepository'
import { AuthSessionProvider } from '../contexts/AuthSessionContext'

const SESSION: AuthSession = {
  token: 'token-123',
  user: {
    idUser: 6,
    name: 'Satoru Gojo',
    email: 'gojo@demo.com',
    phone: '600000000',
    role: 'HEAD_TRAINER',
    active: true,
    registerDate: '2026-01-01T00:00:00.000Z',
  },
}

function sessionRepositoryOf(session: AuthSession): SessionRepository {
  return {
    getSession: () => session,
    saveSession: () => {},
    clearSession: () => {},
  }
}

async function renderPage(session: AuthSession) {
  // Los repositorios se crean al importar la página: el mock debe estar activo
  // antes del import dinámico, igual que en App.test.
  vi.stubEnv('VITE_USE_MOCK', 'true')
  // Las rutinas mock propias se atribuyen al usuario guardado en localStorage.
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session))

  const { default: TrainerPage } = await import('./TrainerPage')

  render(
    <AuthSessionProvider sessionRepository={sessionRepositoryOf(session)}>
      <TrainerPage />
    </AuthSessionProvider>,
  )
}

/** Botón de navegación de Correcciones, con su contador si lo tiene. */
async function findCorrectionsNav() {
  return screen.findByRole('button', { name: /Correcciones/ })
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllEnvs()
})

describe('TrainerPage', () => {
  it('suma solicitudes de ajuste y rutinas rechazadas en el contador de Correcciones', async () => {
    await renderPage(SESSION)

    const corrections = await findCorrectionsNav()

    // 3 solicitudes de ajuste abiertas + 1 rutina rechazada propia.
    await waitFor(() =>
      expect(within(corrections).getByText('4')).toBeInTheDocument(),
    )
    expect(
      screen.getAllByRole('button', { name: /Validar rutinas/ }).length,
    ).toBeGreaterThan(0)
  })

  it('no ofrece la validación de rutinas a un entrenador sin ese rol', async () => {
    await renderPage({ ...SESSION, user: { ...SESSION.user, role: 'TRAINER' } })

    const corrections = await findCorrectionsNav()

    await waitFor(() =>
      expect(within(corrections).getByText('4')).toBeInTheDocument(),
    )
    expect(
      screen.queryAllByRole('button', { name: /Validar rutinas/ }),
    ).toHaveLength(0)
  })
})
