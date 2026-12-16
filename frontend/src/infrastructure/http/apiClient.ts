import axios, { type AxiosError } from 'axios'
import { UNAUTHORIZED_EVENT } from '../../application/events/authEvents'
import { LocalStorageSessionRepository } from '../repositories/auth/LocalStorageSessionRepository'

const sessionRepository = new LocalStorageSessionRepository()

/** Cabecera interna para enviar el JWT también en `/auth/register` (alta desde admin). */
export const AUTH_OPT_IN_HEADER = 'X-Use-Auth'

/**
 * Cliente HTTP compartido por los adaptadores del backend.
 *
 * Adjunta el token guardado en cada petición salvo en el registro público, que
 * es anónimo y fallaría si un token caducado viajara en la cabecera. Cuando el
 * administrador crea usuarios desde su panel, incluye `AUTH_OPT_IN_HEADER`
 * para adjuntar su JWT. Ante un 401 de una ruta protegida limpia la sesión y
 * avisa a la aplicación.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const isRegister = config.url?.endsWith('/auth/register')
  const rawOptIn =
    typeof config.headers.get === 'function'
      ? config.headers.get(AUTH_OPT_IN_HEADER)
      : config.headers[AUTH_OPT_IN_HEADER]
  const forceAuth = rawOptIn === 'true'

  if (rawOptIn !== undefined) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete(AUTH_OPT_IN_HEADER)
    } else {
      delete config.headers[AUTH_OPT_IN_HEADER]
    }
  }

  const token = sessionRepository.getSession()?.token

  if (token && (!isRegister || forceAuth)) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Un 401 en /auth/* son credenciales incorrectas, no una sesión caducada.
    const isAuthRequest = error.config?.url?.startsWith('/auth/')

    if (error.response?.status === 401 && !isAuthRequest) {
      sessionRepository.clearSession()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    return Promise.reject(error)
  },
)

export default apiClient