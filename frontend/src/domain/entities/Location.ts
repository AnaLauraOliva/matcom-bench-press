/** Sede básica del gimnasio. */
export type Location = {
  idLocation: number
  name: string
}

/** Sede con dirección y conteo de clientes para el panel de administración. */
export type ManagedLocation = Location & {
  address: string
  clientsCount: number
}

/** Datos para crear una sede. */
export type CreateLocationInput = {
  name: string
  address: string
}

/** Datos para actualizar parcialmente una sede. */
export type UpdateLocationInput = {
  name?: string
  address?: string
}