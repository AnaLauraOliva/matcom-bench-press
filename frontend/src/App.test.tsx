import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

// El módulo App crea los repositorios al importarse, así que la variable de
// entorno debe estar puesta antes del import dinámico.
describe('App con mocks activos', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it(
    'carga la landing y las sedes sin backend',
    async () => {
      vi.stubEnv('VITE_USE_MOCK', 'true')
      const { default: App } = await import('./App')

      render(<App />)

      const registerButton = await screen.findByRole('button', {
        name: 'Crear cuenta',
      })
      fireEvent.click(registerButton)

      // Las sedes solo aparecen si MockLocationRepository está conectado.
      expect(await screen.findByText('Selecciona una sede')).toBeInTheDocument()
    },
    10000,
  )
})