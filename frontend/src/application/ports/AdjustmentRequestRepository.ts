import type { RoutineAdjustmentRequest } from '../../domain/entities/RoutineAdjustmentRequest'

/** Contrato del listado de solicitudes de ajuste visibles para el entrenador. */
export interface AdjustmentRequestRepository {
  /**
   * Solicita las solicitudes de ajuste de un entrenador.
   *
   * El identificador se envía al backend para que un jefe de sala no reciba las
   * solicitudes dirigidas a otros entrenadores de sus programas.
   */
  getRequests(trainerId: number): Promise<RoutineAdjustmentRequest[]>
  updateState(requestId: number, state: 'En revisión'): Promise<void>
}
