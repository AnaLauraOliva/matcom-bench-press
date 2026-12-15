import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AuthSession } from '../../application/dtos/auth'
import type { SessionRepository } from '../../application/ports/SessionRepository'
import { AUTH_SESSION_KEY } from '../../infrastructure/repositories/auth/LocalStorageSessionRepository'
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
  it('muestra Mi perfil como primera opción del menú lateral', async () => {
    await renderPage(SESSION)

    const navigation = await screen.findByRole('navigation', {
      name: 'Navegación principal',
    })
    const items = within(navigation).getAllByRole('button')

    expect(items[0]).toHaveTextContent('Mi perfil')
  })

  it('suma solicitudes de ajuste y rutinas rechazadas en el contador de Correcciones', async () => {
    await renderPage(SESSION)

    const corrections = await findCorrectionsNav()

    // 2 solicitudes de ajuste pendientes + 1 rutina rechazada propia.
    await waitFor(() =>
      expect(within(corrections).getByText('3')).toBeInTheDocument(),
    )
    expect(
      screen.getAllByRole('button', { name: /Validar rutinas/ }).length,
    ).toBeGreaterThan(0)
  })

  it('no ofrece la validación de rutinas a un entrenador sin ese rol', async () => {
    await renderPage({ ...SESSION, user: { ...SESSION.user, role: 'TRAINER' } })

    const corrections = await findCorrectionsNav()

    await waitFor(() =>
      expect(within(corrections).getByText('3')).toBeInTheDocument(),
    )
    expect(
      screen.queryAllByRole('button', { name: /Validar rutinas/ }),
    ).toHaveLength(0)
  })

  it('muestra las observaciones de una rutina recién rechazada sin recargar', async () => {
    await renderPage({
      ...SESSION,
      user: { ...SESSION.user, idUser: 3, name: 'Carlos Pérez' },
    })

    fireEvent.click(
      (await screen.findAllByRole('button', { name: /Validar rutinas/ }))[0],
    )
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Validar Fuerza · Tren inferior',
      }),
    )

    fireEvent.change(
      await screen.findByLabelText('Observaciones para el entrenador'),
      { target: { value: 'Añadir movilidad de cadera.' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Rechazar' }))

    await screen.findByText(/fue rechazada y devuelta al entrenador/)

    fireEvent.click(await findCorrectionsNav())
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Leer las observaciones de Fuerza · Tren inferior',
      }),
    )

    expect(
      await screen.findByText('Añadir movilidad de cadera.'),
    ).toBeInTheDocument()
  })
})
