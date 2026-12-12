import type { TrainerClientSummaryRepository } from '../../application/ports/TrainerClientSummaryRepository'
import { HttpTrainerClientSummaryRepository } from './HttpTrainerClientSummaryRepository'
import { MockTrainerClientSummaryRepository } from './MockTrainerClientSummaryRepository'

/**
 * Selecciona el adaptador del resumen de clientes según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createTrainerClientSummaryRepository(): TrainerClientSummaryRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockTrainerClientSummaryRepository()
    : new HttpTrainerClientSummaryRepository()
}
