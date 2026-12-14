import type { Location } from './Location'

/** Géneros admitidos para el perfil del cliente. */
export type ClientGender = 'FEMENINO' | 'MASCULINO' | 'OTRO'

/** Estados posibles de la inscripción de un cliente en un programa. */
export type ProgramEnrollmentState = 'Activo' | 'Inactivo' | 'Completado'

/** Inscripción del cliente en un programa de entrenamiento. */
export type ClientProgram = {
  programId: number
  programName: string
  programObjective: string
  programActive: boolean
  state: ProgramEnrollmentState | string
  registrationDate: string
}

/** Perfil completo del cliente obtenido desde `GET /api/users/:id`. */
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

/** Campos editables del perfil enviados a `PATCH /api/users/:id`. */
export type UpdateClientProfileInput = {
  name: string
  phone: string
  age: number
  idLocation: number
}