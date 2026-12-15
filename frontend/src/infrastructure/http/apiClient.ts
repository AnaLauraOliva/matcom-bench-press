import axios, { type AxiosError } from 'axios'
import { UNAUTHORIZED_EVENT } from '../../application/events/authEvents'
import { LocalStorageSessionRepository } from '../repositories/auth/LocalStorageSessionRepository'

const sessionRepository = new LocalStorageSessionRepository()

/**
 * Cliente HTTP compartido por los adaptadores del backend.
 *
 * Adjunta el token guardado en cada petición salvo en el registro, que es
 * anónimo y fallaría si un token caducado viajara en la cabecera. Ante un 401
 * de una ruta protegida limpia la sesión y avisa a la aplicación.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const isRegister = config.url?.endsWith('/auth/register')
  const token = sessionRepository.getSession()?.token

  if (token && !isRegister) {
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
