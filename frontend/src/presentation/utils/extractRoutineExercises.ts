import type { ClientRoutine } from '../../domain/entities/ClientTraining'
import type {
  RoutineIntensity,
  RoutineStructureBlock,
} from '../../domain/entities/Routine'

/** Ejercicio único extraído de la estructura de bloques para registrar sesiones. */
export type ExtractedRoutineExercise = {
  exerciseId: number
  exerciseName: string
  intensity: RoutineIntensity
}

/** Recorre recursivamente los bloques de la rutina y extrae ejercicios únicos. */
export function extractRoutineExercises(
  routine: ClientRoutine,
): ExtractedRoutineExercise[] {
  const seen = new Map<number, ExtractedRoutineExercise>()

  const visit = (blocks: readonly RoutineStructureBlock[]) => {
    for (const block of blocks) {
      for (const exercise of block.exercises) {
        if (!seen.has(exercise.exerciseId)) {
          seen.set(exercise.exerciseId, {
            exerciseId: exercise.exerciseId,
            exerciseName:
              exercise.exerciseName ?? `Ejercicio #${exercise.exerciseId}`,
            intensity: exercise.intensity,
          })
        }
      }
      if (block.blocks.length > 0) {
        visit(block.blocks)
      }
    }
  }

  visit(routine.blocks)
  return [...seen.values()]
}
