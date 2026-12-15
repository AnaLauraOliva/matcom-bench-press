import type { AdjustmentRequestRepository } from '../../../application/ports/AdjustmentRequestRepository'
import { HttpAdjustmentRequestRepository } from './HttpAdjustmentRequestRepository'
import { MockAdjustmentRequestRepository } from './MockAdjustmentRequestRepository'

/**
 * Selecciona el adaptador de solicitudes de ajuste según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa el mock; cualquier otro usa el backend.
 */
export function createAdjustmentRequestRepository(): AdjustmentRequestRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockAdjustmentRequestRepository()
    : new HttpAdjustmentRequestRepository()
}
