import type { AdjustmentRequestRepository } from '../../../application/ports/AdjustmentRequestRepository'
import type { RoutineAdjustmentRequest } from '../../../domain/entities/RoutineAdjustmentRequest'

/**
 * Solicitudes de ajuste de demostración, cruzadas con clientes y rutinas que ya
 * existen en los mocks de inscripciones y rutinas.
 */
const REQUESTS: RoutineAdjustmentRequest[] = [
  {
    id: 1,
    clientId: 15,
    clientName: 'Sofía Herrera',
    routineId: 7,
    routineName: 'Empuje y tracción',
    reason: 'Me cuesta completar las últimas series de press militar.',
    state: 'Pendiente',
    date: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 2,
    clientId: 16,
    clientName: 'Pablo Navarro',
    routineId: 8,
    routineName: 'Circuito metabólico',
    reason: null,
    state: 'En revisión',
    date: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 3,
    clientId: 9,
    clientName: 'Ana Pérez',
    routineId: 1,
    routineName: 'Fuerza · Tren superior',
    reason: 'Quiero reducir la duración del calentamiento.',
    state: 'Pendiente',
    date: '2026-12-08T00:00:00.000Z',
  },
]

/** Proporciona solicitudes de ajuste de demostración sin backend. */
export class MockAdjustmentRequestRepository implements AdjustmentRequestRepository {
  async updateState(requestId: number, state: 'En revisión'): Promise<void> {
    const request = REQUESTS.find((item) => item.id === requestId)
    if (request) request.state = state
  }

  async applyAdjustment(requestId: number, newRoutineId: number): Promise<void> {
    void newRoutineId
    const request = REQUESTS.find((item) => item.id === requestId)
    if (request) request.state = 'Aplicado'
  }

  // shortcut: el mock no distingue destinatario; devuelve las mismas solicitudes demo a cualquier entrenador.
  async getRequests(): Promise<RoutineAdjustmentRequest[]> {
    return REQUESTS
  }
}
