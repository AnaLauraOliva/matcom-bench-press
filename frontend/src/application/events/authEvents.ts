/**
 * Evento de ventana que avisa a la aplicación de que la sesión ya no es válida.
 *
 * Lo emite el cliente HTTP al recibir un 401 y lo escucha el contexto de
 * autenticación para limpiar la sesión y volver al inicio.
 */
export const UNAUTHORIZED_EVENT = 'matcom:unauthorized'
