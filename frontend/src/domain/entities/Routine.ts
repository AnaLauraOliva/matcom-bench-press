import type { IntensityLevel } from './Exercise'

/** Tipo de bloque estructural de una rutina en MongoDB. */
export type RoutineBlockType = 'Calentamiento' | 'Circuito' | 'Serie' | 'Descanso'

/** Ejercicio dentro de un bloque de la estructura de una rutina. */
export type RoutineStructureExercise = {
  exerciseId: number
  exerciseName: string | null
  order: number
  sets: number | null
  repetitions: number | null
  time: number | null
  intensity: IntensityLevel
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

/**
 * Formatea un tiempo en segundos como minutos y segundos.
 * Devuelve `null` si no hay tiempo positivo.
 */
export function formatSeconds(seconds: number | null): string | null {
  if (seconds == null || seconds <= 0) return null

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  const parts: string[] = []

  if (minutes > 0) parts.push(`${minutes} min`)
  if (remainingSeconds > 0) parts.push(`${remainingSeconds} s`)

  return parts.join(' ')
}
