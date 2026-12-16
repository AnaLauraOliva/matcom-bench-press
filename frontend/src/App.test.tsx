import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

// App crea los repositorios al importarse: el entorno debe estar activo antes
// del import. `vi.hoisted` se ejecuta antes de las importaciones, así que el
// módulo se carga una sola vez con los mocks y su coste de transformación no
// cuenta dentro del timeout de la prueba.
vi.hoisted(() => {
  vi.stubEnv('VITE_USE_MOCK', 'true')
})

import App from './App'

describe('App con mocks activos', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it(
    'carga la landing y las sedes sin backend',
    async () => {
      render(<App />)

      const registerButton = await screen.findByRole('button', {
        name: 'Crear cuenta',
      })
      fireEvent.click(registerButton)

      // Las sedes solo aparecen si MockLocationRepository está conectado.
      expect(await screen.findByText('Selecciona una sede')).toBeInTheDocument()
    },
    15000,
  )
})
