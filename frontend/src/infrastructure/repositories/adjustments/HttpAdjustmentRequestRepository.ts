import type { AdjustmentRequestRepository } from '../../../application/ports/AdjustmentRequestRepository'
import type { RoutineAdjustmentRequest } from '../../../domain/entities/RoutineAdjustmentRequest'
import apiClient from '../../http/apiClient'
import { mapAdjustmentRequest, type ApiAdjustmentRequestPage } from '../shared/httpMappers'

/** Tamaño máximo de página aceptado por GET /adjustment-requests. */
const REQUESTS_PAGE_SIZE = 100

/**
 * Adaptador HTTP de las solicitudes de ajuste de rutina.
 *
 * GET /adjustment-requests devuelve las dirigidas al entrenador autenticado.
 */
export class HttpAdjustmentRequestRepository implements AdjustmentRequestRepository {
  async updateState(requestId: number, state: 'En revisión'): Promise<void> {
    await apiClient.patch(`/adjustment-requests/${requestId}`, { state })
  }

  async applyAdjustment(requestId: number, newRoutineId: number): Promise<void> {
    await apiClient.patch(`/adjustment-requests/${requestId}`, {
      state: 'Aplicado',
      newRoutineId,
    })
  }

  async getRequests(trainerId: number): Promise<RoutineAdjustmentRequest[]> {
    // shortcut: se lee una sola página; paginar si un entrenador acumula más de 100 solicitudes.
    const response = await apiClient.get<ApiAdjustmentRequestPage>('/adjustment-requests', {
      params: { page: 1, limit: REQUESTS_PAGE_SIZE, trainerId },
    })

    return response.data.items.map(mapAdjustmentRequest)
  }
}
