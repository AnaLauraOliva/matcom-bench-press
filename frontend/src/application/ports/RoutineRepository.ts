import type {
  RoutineBlockType,
  RoutineStructure,
  RoutineSummary,
} from '../../domain/entities/Routine'

/** Ejercicio dentro de un bloque de la estructura que se envía al backend. */
export type ManualRoutineBlockExercise = {
  exerciseId: number
  order: number
  sets: number | null
  repetitions: number | null
  time: number | null
}

/** Bloque estructural que se envía al backend; puede anidar otros bloques. */
export type ManualRoutineBlock = {
  type: RoutineBlockType
  order: number
  duration: number | null
  repetitions: number | null
  rest: number | null
  exercises: readonly ManualRoutineBlockExercise[]
  blocks: readonly ManualRoutineBlock[]
}

/** Estructura de bloques que se envía al backend. */
export type ManualRoutineStructure = {
  version: number
  blocks: readonly ManualRoutineBlock[]
}

/** Datos para crear o modificar una rutina manualmente (forma del backend). */
export type ManualRoutineInput = {
  name: string
  programIds: readonly number[]
  exerciseIds: readonly number[]
  structure: ManualRoutineStructure
  force?: boolean
}

/** Contrato de acceso a las rutinas visibles y a su estructura de bloques. */
export interface RoutineRepository {
  getAll(): Promise<RoutineSummary[]>
  getStructure(routineId: number): Promise<RoutineStructure>
  createManualRoutine(input: ManualRoutineInput): Promise<number>
  updateManualRoutine(
    routineId: number,
    input: ManualRoutineInput,
  ): Promise<void>
  delete(routineId: number): Promise<void>
}
