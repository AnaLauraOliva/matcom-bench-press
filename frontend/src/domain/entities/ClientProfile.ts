import type { Location } from './Location'

/** Géneros admitidos para el perfil del cliente. */
export type ClientGender = 'FEMENINO' | 'MASCULINO' | 'OTRO'

/** Programa de entrenamiento en el que el cliente está inscrito. */
export type ClientProgram = {
  id: number
  name: string
  objective: string
  enrolledAt: string
  active: boolean
}

/** Perfil completo del cliente dentro del gimnasio. */
export type ClientProfile = {
  idUser: number
  name: string
  email: string
  phone: string
  age: number
  gender: ClientGender
  location: Location
  active: boolean
  registerDate: string
  enrolledPrograms: ClientProgram[]
}

/** Datos modificables del perfil del cliente. */
export type UpdateClientProfileInput = {
  name: string
  phone: string
  age: number
  idLocation: number
}