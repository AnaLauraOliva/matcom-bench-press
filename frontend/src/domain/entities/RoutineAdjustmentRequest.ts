/** Estados de una solicitud de ajuste de rutina, tal como los expone el backend. */
export type AdjustmentRequestState =
  | 'Pendiente'
  | 'En revisión'
  | 'Aplicado'
  | 'Rechazado'
  | 'Cancelada'

/** Estados en los que la solicitud aún espera la atención del entrenador. */
export const OPEN_ADJUSTMENT_REQUEST_STATES: readonly AdjustmentRequestState[] = [
  'Pendiente',
  'En revisión',
]

/**
 * Solicitud de un cliente para ajustar una rutina que tiene asignada.
 *
 * Solo incluye los datos que necesita el panel del entrenador.
 */
export type RoutineAdjustmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  /** Motivo escrito por el cliente; puede no haberlo indicado. */
  reason: string | null
  state: AdjustmentRequestState
  date: string
}

/** Indica si la solicitud sigue abierta y, por tanto, pendiente de atender. */
export function isOpenAdjustmentRequest(request: RoutineAdjustmentRequest): boolean {
  return OPEN_ADJUSTMENT_REQUEST_STATES.includes(request.state)
}
