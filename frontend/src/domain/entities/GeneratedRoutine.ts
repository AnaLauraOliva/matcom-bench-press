import type { TrainingProgramSummary } from './TrainingProgram'
import type { Exercise, ExerciseType, IntensityLevel } from './Exercise'
import type { RoutineStructureBlock } from './Routine'

/** Bloque generado con la misma forma que se guarda en MongoDB. */
export type GeneratedRoutineBlock = RoutineStructureBlock

/** Rutina generada, lista para mostrar o conectar al backend. */
export type GeneratedRoutine = {
  /** Identificador con el que la rutina quedó persistida. */
  id?: number
  name: string
  program: string
  programNames?: string[]
  blocks: GeneratedRoutineBlock[]
}

/** Parámetros que se envían al backend para que genere la rutina. */
export type GenerateRoutineRequest = {
  /** Programas de entrenamiento seleccionados; al menos uno. */
  programs: TrainingProgramSummary[]
  /** Ejercicios del banco seleccionados, con la intensidad asignada a cada uno. */
  exercises: Exercise[]
  exerciseCount: number
  muscleGroupIds: number[]
  typeProportions: Record<ExerciseType, number>
  intensity: IntensityLevel
  /** Nombre elegido para la rutina; si está vacío el backend genera uno. */
  name: string
}
