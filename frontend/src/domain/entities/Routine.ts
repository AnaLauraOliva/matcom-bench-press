import type { TrainingProgramSummary } from './TrainingProgram'

/** Estado de validación de una rutina, tal como lo expone el backend. */
export type RoutineValidationStatus = 'Pendiente' | 'Aprobada' | 'Rechazada'

/** Decisión del jefe de sala sobre una rutina pendiente. */
export type RoutineValidationDecision = 'approve' | 'reject'

/** Datos que acompañan a una decisión de validación. */
export type RoutineValidationInput = {
  routineId: number
  decision: RoutineValidationDecision
  /** Observaciones para el entrenador; obligatorias al rechazar la rutina. */
  observations?: string
}


/** Tipo de bloque estructural de una rutina. */
export type RoutineBlockType = 'Calentamiento' | 'Circuito' | 'Serie' | 'Descanso'

/** Intensidad de un ejercicio dentro de un bloque. */
export type RoutineIntensity = 'Bajo' | 'Medio' | 'Alto'

/** Rutina visible para el usuario, sin su estructura de bloques. */
export type RoutineSummary = {
  id: number
  name: string
  date: string
  idCreator: number
  creatorName: string
  programNames: string[]
  assignedClientsCount: number
  validationStatus: RoutineValidationStatus
  validationObservations?: string | null
  /** Verdadero si la rutina fue creada forzadamente (excluida de duplicados). */
  force?: boolean
}

/** Ejercicio dentro de un bloque de la estructura de una rutina. */
export type RoutineStructureExercise = {
  exerciseId: number
  exerciseName: string | null
  order: number
  sets: number | null
  repetitions: number | null
  time: number | null
  intensity: RoutineIntensity
}

/** Bloque estructural de una rutina; puede anidar otros bloques. */
export type RoutineStructureBlock = {
  type: RoutineBlockType
  order: number
  duration: number | null
  repetitions: number | null
  rest: number | null
  exercises: RoutineStructureExercise[]
  blocks: RoutineStructureBlock[]
}

/** Estructura de bloques almacenada para una rutina. */
export type RoutineStructure = {
  blocks: RoutineStructureBlock[]
  hasStructure: boolean
}

/**
 * Indica si una rutina coincide con un término de búsqueda.
 *
 * Compara, sin distinguir mayúsculas, con el nombre de la rutina, el del
 * creador y los nombres de sus programas. Un término vacío acepta todas.
 */
export function routineMatchesSearch(routine: RoutineSummary, searchTerm: string): boolean {
  const term = searchTerm.trim().toLocaleLowerCase()

  if (!term) return true

  return `${routine.name} ${routine.creatorName} ${routine.programNames.join(' ')}`
    .toLocaleLowerCase()
    .includes(term)
}

/**
 * Rutinas aprobadas que pertenecen a un programa.
 *
 * Solo una rutina aprobada puede asignarse a un cliente.
 */
export function approvedRoutinesForProgram(
  routines: readonly RoutineSummary[],
  programName: string,
): RoutineSummary[] {
  return routines.filter(
    (routine) =>
      routine.validationStatus === 'Aprobada' && routine.programNames.includes(programName),
  )
}

/**
 * Rutinas pendientes que el entrenador puede validar.
 *
 * Se incluye una rutina si puede validar en TODOS sus programas, igual que
 * exige el backend para aceptar, rechazar y listar pendientes.
 */
export function pendingRoutinesToValidate(
  routines: readonly RoutineSummary[],
  programs: readonly TrainingProgramSummary[],
): RoutineSummary[] {
  // shortcut: se compara por nombre porque RoutineSummary solo expone programNames; pasar a ids si el backend los añade.
  const validatablePrograms = new Set(
    programs.filter((program) => program.canValidate).map((program) => program.name),
  )

  return routines.filter(
    (routine) =>
      routine.validationStatus === 'Pendiente' &&
      routine.programNames.length > 0 &&
      routine.programNames.every((name) => validatablePrograms.has(name)),
  )
}

/**
 * Rutinas creadas por un entrenador que un jefe de sala rechazó.
 *
 * Son las que el entrenador debe corregir y volver a enviar a validación.
 */
export function rejectedRoutinesToCorrect(
  routines: readonly RoutineSummary[],
  creatorId: number,
): RoutineSummary[] {
  return routines.filter(
    (routine) =>
      routine.idCreator === creatorId && routine.validationStatus === 'Rechazada',
  )
}

/**
 * Suma los clientes asignados a las rutinas creadas por un entrenador.
 *
 * Cada rutina aporta su propio contador, así que un cliente con varias rutinas
 * cuenta una vez por rutina.
 */
export function totalAssignedClients(
  routines: readonly RoutineSummary[],
  creatorId: number,
): number {
  return routines
    .filter((routine) => routine.idCreator === creatorId)
    .reduce((total, routine) => total + routine.assignedClientsCount, 0)
}

/**
 * Datos para decidir si un usuario puede eliminar una rutina.
 */
export type CanDeleteRoutineInput = {
  routine: RoutineSummary
  creatorId: number
  isHeadTrainer: boolean
  /** Nombres de los programas que el jefe de sala puede validar. */
  validatableProgramNames: string[]
}

/**
 * Indica si el usuario actual puede eliminar una rutina.
 *
 * Reglas:
 * - No se pueden eliminar rutinas con clientes asignados.
 * - El entrenador solo puede eliminar las que creó.
 * - El jefe de sala puede, además, eliminar las que puede validar en todos
 *   sus programas.
 * - No hay filtro por estado de validación.
 */
export function canDeleteRoutine(input: CanDeleteRoutineInput): boolean {
  const { routine, creatorId, isHeadTrainer, validatableProgramNames } = input

  if (routine.assignedClientsCount > 0) return false

  if (routine.idCreator === creatorId) return true

  if (
    isHeadTrainer &&
    validatableProgramNames.length > 0 &&
    routine.programNames.every((name) => validatableProgramNames.includes(name))
  ) {
    return true
  }

  return false
}

/**
 * Formatea una duración en segundos como minutos y segundos.
 *
 * Omite las partes que valen cero y devuelve `null` si no hay duración.
 * Por ejemplo: 90 → "1 min 30 s"; 60 → "1 min"; 30 → "30 s".
 */
export function formatDuration(seconds: number | null): string | null {
  if (seconds == null || seconds <= 0) return null

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  const parts: string[] = []

  if (minutes > 0) parts.push(`${minutes} min`)
  if (remainingSeconds > 0) parts.push(`${remainingSeconds} s`)

  return parts.join(' ')
}