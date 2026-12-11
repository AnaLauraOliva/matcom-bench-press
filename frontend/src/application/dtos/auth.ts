/** Credenciales que envía la pantalla de acceso. */
export type LoginData = {
  email: string
  password: string
}

/** Roles definidos por el backend; cada uno abre un panel distinto. */
export type UserRole =
  | 'ADMIN'
  | 'TRAINER'
  | 'HEAD_TRAINER'
  | 'CLIENT'

/** Información pública del usuario autenticado; nunca incluye la contraseña. */
export type AuthenticatedUser = {
  idUser: number
  name: string
  email: string
  phone: string
  role: UserRole
  active: boolean
  registerDate: string
}

/** Token y usuario devueltos al iniciar sesión. */
export type LoginResponse = {
  token: string
  user: AuthenticatedUser
}

/**
 * Datos necesarios para registrar un cliente.
 *
 * El registro público solo crea clientes: el rol es fijo y no se aceptan aquí
 * otros roles.
 */
export type RegisterClientData = {
  name: string
  email: string
  phone: string
  password: string
  role: 'CLIENT'
  age: number
  gender: 'FEMENINO' | 'MASCULINO' | 'OTRO'
  idLocation: number
}

/** Respuesta del registro (HTTP 201): el usuario creado, sin token. */
export type RegisterResponse = {
  user: AuthenticatedUser
}

/** Sesión persistida: token más los datos públicos del usuario. */
export type AuthSession = {
  token: string
  user: AuthenticatedUser
}