import type { SessionRepository } from '../../../application/ports/SessionRepository'
import type { AuthSession } from '../../../application/dtos/auth'

/** Clave de `localStorage` donde se persiste la sesión autenticada. */
export const AUTH_SESSION_KEY = 'matcom_auth_session'

/** Roles que la aplicación sabe enrutar; cualquier otro invalida la sesión. */
const USER_ROLES: readonly string[] = ['ADMIN', 'TRAINER', 'HEAD_TRAINER', 'CLIENT']

/**
 * Comprueba que el valor guardado tiene la forma de una sesión utilizable.
 *
 * Un JSON válido pero incompleto (por ejemplo `{}` o una versión antigua) haría
 * fallar la lectura de `user.role` al proteger las rutas.
 */
function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false

  const session = value as Record<string, unknown>
  const user = session.user

  if (typeof session.token !== 'string' || session.token.length === 0) return false
  if (typeof user !== 'object' || user === null) return false

  const { idUser, name, role } = user as Record<string, unknown>

  return (
    typeof idUser === 'number' &&
    typeof name === 'string' &&
    typeof role === 'string' &&
    USER_ROLES.includes(role)
  )
}

/**
 * Implementa la persistencia de la sesión utilizando localStorage.
 */
export class LocalStorageSessionRepository implements SessionRepository {
  /**
   * Recupera la sesión almacenada.
   * Si no existe, está dañada o no tiene la forma esperada, devuelve null.
   */
  getSession(): AuthSession | null {
    try {
      const storedSession = localStorage.getItem(AUTH_SESSION_KEY)

      if (!storedSession) {
        return null
      }

      const session: unknown = JSON.parse(storedSession)

      if (!isAuthSession(session)) {
        this.clearSession()
        return null
      }

      return session
    } catch (error) {
      console.error('No se pudo recuperar la sesión:', error)

      this.clearSession()
      return null
    }
  }

  /**
   * Guarda el token y los datos del usuario.
   */
  saveSession(session: AuthSession): void {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session))
  }

  /**
   * Elimina la sesión almacenada.
   */
  clearSession(): void {
    localStorage.removeItem(AUTH_SESSION_KEY)
  }
}