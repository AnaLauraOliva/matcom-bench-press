import type { TrainingProgram } from './TrainerDashboard'
import type { Exercise, ExerciseType, IntensityLevel } from './Exercise'
import type { RoutineStructureBlock } from './Routine'

/** Bloque generado con la misma forma que se guarda en MongoDB. */
export type GeneratedRoutineBlock = RoutineStructureBlock

/** Rutina generada, lista para mostrar o conectar al backend. */
export type GeneratedRoutine = {
  id?: number
  name: string
  program: string
  exercises: Exercise[]
  blocks: GeneratedRoutineBlock[]
}

/** Parámetros que se envían para generar una rutina. */
export type GenerateRoutineRequest = {
  /** Programas de entrenamiento seleccionados; al menos uno. */
  programs: TrainingProgram[]
  /** Ejercicios marcados opcionalmente por el entrenador (puede ir vacío). */
  exercises: Exercise[]
  /** Banco disponible para selección automática en modo mock. */
  availableExercises?: Exercise[]
  exerciseCount: number
  muscleGroupIds: number[]
  typeProportions: Record<ExerciseType, number>
  intensity: IntensityLevel
  /** Nombre elegido para la rutina; si está vacío se genera uno automáticamente. */
  name: string
}
