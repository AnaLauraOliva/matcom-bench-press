/** Permisos del usuario sobre un programa de entrenamiento. */
export type ProgramPermissions = {
  canGenerate: boolean
  canValidate: boolean
}

/** Programa de entrenamiento tal como lo expone el backend. */
export type TrainingProgramSummary = {
  id: number
  name: string
  active: boolean
  objective: string
  description: string
  enrolledClientsCount: number
  routineCount: number
  permissions: ProgramPermissions
}

/**
 * Indica si el usuario atiende un programa.
 *
 * Se considera que lo atiende si puede generar o validar rutinas en él; el
 * permiso de asignación no se expone por separado en el contrato actual.
 */
export function attendsProgram(program: TrainingProgramSummary): boolean {
  return program.permissions.canGenerate || program.permissions.canValidate
}

/** Suma las inscripciones de los programas que el usuario atiende. */
export function totalAttendedEnrollments(programs: readonly TrainingProgramSummary[]): number {
  return programs
    .filter(attendsProgram)
    .reduce((total, program) => total + program.enrolledClientsCount, 0)
}
