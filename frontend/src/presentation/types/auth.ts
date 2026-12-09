/** Modo del modal: iniciar sesión o crear una cuenta. */
export type AuthMode = 'login' | 'register'

/**
 * Valores del formulario de autenticación.
 *
 * Todo se guarda como texto porque los campos son inputs controlados; la
 * conversión a número de `age` e `idLocation` ocurre al enviar.
 */
export type AuthForm = {
  name: string
  email: string
  phone: string
  password: string
  age: string
  gender: '' | 'FEMENINO' | 'MASCULINO' | 'OTRO'
  idLocation: string
}