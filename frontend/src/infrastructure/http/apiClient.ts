import axios from 'axios'
import { AUTH_SESSION_KEY } from '../repositories/LocalStorageSessionRepository'

/**
 * Cliente HTTP compartido por los adaptadores del backend.
 *
 * Adjunta el token guardado en cada petición salvo en el registro, que es
 * anónimo y fallaría si un token caducado viajara en la cabecera.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const isRegister = config.url?.endsWith('/auth/register')
  const storedSession = localStorage.getItem(AUTH_SESSION_KEY)

  if (storedSession && !isRegister) {
    try {
      const session = JSON.parse(storedSession) as { token: string }

      config.headers.Authorization = `Bearer ${session.token}`
    } catch (error) {
      console.error('No se pudo recuperar el token:', error)
    }
  }

  return config
})

export default apiClient