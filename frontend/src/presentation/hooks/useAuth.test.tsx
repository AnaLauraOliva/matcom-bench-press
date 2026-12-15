import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { FormEvent } from 'react'

import { useAuth } from './useAuth'
import { Login } from '../../application/use-cases/auth/Login'
import { RegisterClient } from '../../application/use-cases/auth/RegisterClient'
import { GetLocations } from '../../application/use-cases/location/GetLocations'
import { MockAuthRepository } from '../../infrastructure/repositories/auth/MockAuthRepository'
import { MockLocationRepository } from '../../infrastructure/repositories/locations/MockLocationRepository'

import type { AuthRepository } from '../../application/ports/AuthRepository'
import type { LoginResponse, RegisterResponse } from '../../application/dtos/auth'

// Los handlers esperan un evento de formulario; no se usa el DOM real.
const submitEvent = {
  preventDefault: vi.fn(),
} as unknown as FormEvent<HTMLFormElement>

/**
 * Monta el hook con casos de uso estables y espera a que carguen las sedes.
 *
 * Los casos de uso se crean una sola vez porque `getLocationsUseCase` es
 * dependencia del efecto: si cambiara de identidad en cada render, la carga se
 * repetiría indefinidamente.
 */
async function setup(authRepository: AuthRepository = new MockAuthRepository()) {
  const onLoginSuccess = vi.fn()

  // Los casos de uso se crean una vez para que el efecto de sedes no se repita.
  const loginUseCase = new Login(authRepository)
  const registerClientUseCase = new RegisterClient(authRepository)
  const getLocationsUseCase = new GetLocations(new MockLocationRepository())

  const hook = renderHook(() =>
    useAuth({
      loginUseCase,
      registerClientUseCase,
      getLocationsUseCase,
      onLoginSuccess,
    }),
  )

  await waitFor(() => {
    expect(hook.result.current.locations.length).toBeGreaterThan(0)
  })

  return { ...hook, onLoginSuccess }
}

// Cubre el flujo que consume el modal: validaciones, éxito y error.
describe('useAuth', () => {
  it('carga las sedes al montar', async () => {
    const { result } = await setup()

    expect(result.current.locationsError).toBe('')
    expect(result.current.isLoadingLocations).toBe(false)
  })

  it('exige elegir un género al registrarse', async () => {
    const { result } = await setup()

    act(() => result.current.openAuth('register'))
    await act(async () => {
      await result.current.handleSubmit(submitEvent)
    })

    expect(result.current.message).toBe('Selecciona una opción de género.')
  })

  it('exige elegir una sede al registrarse', async () => {
    const { result } = await setup()

    act(() => result.current.openAuth('register'))
    act(() => result.current.handleFormChange('gender', 'FEMENINO'))
    await act(async () => {
      await result.current.handleSubmit(submitEvent)
    })

    expect(result.current.message).toBe('Selecciona una sede del gimnasio.')
  })

  it('inicia sesión y notifica al padre', async () => {
    const { result, onLoginSuccess } = await setup()

    act(() => result.current.openAuth('login'))
    act(() => {
      result.current.handleFormChange('email', 'admin@demo.com')
      result.current.handleFormChange('password', 'cualquiera')
    })
    await act(async () => {
      await result.current.handleSubmit(submitEvent)
    })

    expect(onLoginSuccess).toHaveBeenCalledTimes(1)
    expect(onLoginSuccess.mock.calls[0][0].user.role).toBe('ADMIN')
  })

  it('marca el registro como completado', async () => {
    const { result } = await setup()

    act(() => result.current.openAuth('register'))
    act(() => {
      result.current.handleFormChange('name', 'Ana Demo')
      result.current.handleFormChange('email', 'ana@ejemplo.com')
      result.current.handleFormChange('phone', '600000000')
      result.current.handleFormChange('age', '30')
      result.current.handleFormChange('gender', 'FEMENINO')
      result.current.handleFormChange('idLocation', '1')
      result.current.handleFormChange('password', 'secreta1!')
    })
    await act(async () => {
      await result.current.handleSubmit(submitEvent)
    })

    expect(result.current.registrationCompleted).toBe(true)
  })

  it('muestra el error cuando falla el inicio de sesión', async () => {
    // Repositorio que fuerza el camino de error para probar el mensaje.
    class FailingAuthRepository implements AuthRepository {
      async login(): Promise<LoginResponse> {
        throw new Error('Credenciales inválidas')
      }

      async register(): Promise<RegisterResponse> {
        throw new Error('No implementado: esta prueba solo ejercita el login')
      }
    }

    const { result } = await setup(new FailingAuthRepository())

    act(() => result.current.openAuth('login'))
    await act(async () => {
      await result.current.handleSubmit(submitEvent)
    })

    expect(result.current.message).toBe('Credenciales inválidas')
  })
})
