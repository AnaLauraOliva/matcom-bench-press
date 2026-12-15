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
