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

  /**
   * Aplica la solicitud de ajuste: la pasa a `Aplicado` con el vínculo
   * `id_viejo->id_nuevo`, registra `Es_Modificacion` y reemplaza la
   * asignación activa del cliente por la nueva rutina. El backend lo resuelve
   * con PATCH /adjustment-requests/:id.
   */
  applyAdjustment(requestId: number, newRoutineId: number): Promise<void>
}
