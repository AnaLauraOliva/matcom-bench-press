import { useEffect, useState, type ReactNode } from 'react'

import type { AuthSession } from '../../application/dtos/auth'
import { UNAUTHORIZED_EVENT } from '../../application/events/authEvents'
import type { SessionRepository } from '../../application/ports/SessionRepository'

import {
  AuthSessionContext,
} from './useAuthSession'

type AuthSessionProviderProps = {
  children: ReactNode
  /** Persistencia de la sesión; permite sustituir localStorage en pruebas. */
  sessionRepository: SessionRepository
}

/**
 * Proporciona el estado de autenticación a toda la aplicación.
 */
export function AuthSessionProvider({
  children,
  sessionRepository,
}: AuthSessionProviderProps) {
  // Recuperamos la sesión al iniciar la aplicación; se hace en el inicializador
  // perezoso para leer localStorage una sola vez.
  const [session, setCurrentSession] = useState<AuthSession | null>(
    () => sessionRepository.getSession(),
  )

  // Un 401 en una petición protegida invalida la sesión; ProtectedRoute se
  // encarga de llevar al inicio al no encontrar sesión.
  useEffect(() => {
    const handleUnauthorized = () => {
      sessionRepository.clearSession()
      setCurrentSession(null)
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)

    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [sessionRepository])

  /**
   * Actualiza el estado y persiste la sesión.
   */
  function setSession(newSession: AuthSession) {
    sessionRepository.saveSession(newSession)
    setCurrentSession(newSession)
  }

  /**
   * Cierra la sesión y elimina los datos almacenados.
   */
  function logout() {
    sessionRepository.clearSession()
    setCurrentSession(null)
  }

  return (
    <AuthSessionContext.Provider value={{ session, setSession, logout }}>
      {children}
    </AuthSessionContext.Provider>
  )
}