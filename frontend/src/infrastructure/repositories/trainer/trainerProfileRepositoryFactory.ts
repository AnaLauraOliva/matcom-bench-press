import type { TrainerProfileRepository } from '../../../application/ports/TrainerProfileRepository'
import { HttpTrainerProfileRepository } from './HttpTrainerProfileRepository'
import { MockTrainerProfileRepository } from './MockTrainerProfileRepository'

/**
 * Selecciona el adaptador del perfil del entrenador según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend real.
 */
export function createTrainerProfileRepository(): TrainerProfileRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockTrainerProfileRepository()
    : new HttpTrainerProfileRepository()
}
