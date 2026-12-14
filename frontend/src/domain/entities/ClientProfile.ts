import type { Location } from './Location'

/** Géneros admitidos para el perfil del cliente. */
export type ClientGender = 'FEMENINO' | 'MASCULINO' | 'OTRO'

/** Estados posibles de la inscripción de un cliente en un programa. */
export type ProgramEnrollmentState = 'Activo' | 'Inactivo' | 'Completado'

/** Tipos de solicitud de inscripción de un cliente en un programa. */
export type EnrollmentRequestType = 'ASIGNAR' | 'REASIGNAR' | 'DESASIGNAR'

/** Inscripción del cliente en un programa de entrenamiento. */
export type ClientProgram = {
  programId: number
  programName: string
  programObjective: string
  programActive: boolean
  state: ProgramEnrollmentState | string
  registrationDate: string
}

/** Programa del catálogo general del gimnasio (`GET /api/programs`). */
export type GymProgram = {
  programId: number
  name: string
  objective: string
  description: string
  active: boolean
  routineCount: number
  enrolledClientsCount: number
}

/** Solicitud pendiente de inscripción, reasignación o baja en un programa. */
export type ProgramEnrollmentRequest = {
  id: number
  clientId: number
  clientName: string
  programId: number
  programName: string
  date: string
  type: EnrollmentRequestType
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
  email: string
  phone: string
  age: number
  gender: ClientGender
  idLocation: number
  password?: string
}