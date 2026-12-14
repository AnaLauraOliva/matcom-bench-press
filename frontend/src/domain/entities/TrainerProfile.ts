/** Perfil del entrenador o jefe de sala obtenido desde `GET /api/users/:id`. */
export type TrainerProfile = {
  idUser: number
  name: string
  email: string
  phone: string
  specialty: string
  active: boolean
  registerDate: string
}

/** Campos editables del perfil enviados a `PATCH /api/users/:id`. */
export type UpdateTrainerProfileInput = {
  name: string
  email: string
  phone: string
  password?: string
}
