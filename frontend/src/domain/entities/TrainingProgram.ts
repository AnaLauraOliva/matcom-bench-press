import type { MuscleGroup } from './Exercise'

/** Programa de entrenamiento tal como lo expone el backend, con los permisos del entrenador. */
export type TrainingProgramSummary = {
  id: number
  name: string
  active: boolean
  objective: string
  description: string
  enrolledClientsCount: number
  routineCount: number
  /** Verdadero si el entrenador puede generar rutinas en el programa. */
  canGenerate: boolean
  /** Verdadero si el entrenador puede validar rutinas del programa. */
  canValidate: boolean
  /** Grupos musculares que cubre el ciclo del programa (si están cargados). */
  muscleGroups?: MuscleGroup[]
}

/** Datos requeridos por POST /api/programs para crear un programa. */
export type CreateProgramInput = {
  name: string
  objective: string
  description: string
  muscleGroupIds: number[]
}

/** Datos permitidos por PATCH /api/programs/:id para editar un programa. */
export type UpdateProgramInput = {
  name?: string
  objective?: string
  description?: string
  active?: boolean
  muscleGroupIds?: number[]
}

/** Permisos asignables a un entrenador en un programa (PATCH /api/programs/:id/trainers/:trainerId). */
export type SetTrainerProgramPermissionsInput = {
  programId: number
  trainerId: number
  canGenerate: boolean
  canValidate: boolean
}

/** Datos para que un administrador inscriba directamente a un cliente (POST /api/programs/:id/clients). */
export type AdminEnrollClientInput = {
  programId: number
  clientId: number
  state?: 'Activo' | 'Inactivo' | 'Completado'
}

/** Indica si el entrenador genera o valida rutinas en el programa. */
export function attendsProgram(program: TrainingProgramSummary): boolean {
  return program.canGenerate || program.canValidate
}

/** Suma las inscripciones de los programas que el entrenador atiende. */
export function totalAttendedEnrollments(programs: readonly TrainingProgramSummary[]): number {
  return programs
    .filter(attendsProgram)
    .reduce((total, program) => total + program.enrolledClientsCount, 0)
}