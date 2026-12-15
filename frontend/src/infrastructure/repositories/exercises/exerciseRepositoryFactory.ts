import type { ExerciseRepository } from '../../../application/ports/ExerciseRepository'
import { HttpExerciseRepository } from './HttpExerciseRepository'
import { MockExerciseRepository } from './MockExerciseRepository'

/**
 * Selecciona el adaptador del banco de ejercicios según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createExerciseRepository(): ExerciseRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockExerciseRepository()
    : new HttpExerciseRepository()
}
