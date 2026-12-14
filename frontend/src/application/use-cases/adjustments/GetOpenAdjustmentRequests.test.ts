import { describe, expect, it } from 'vitest'

import type {
  AdjustmentRequestState,
  RoutineAdjustmentRequest,
} from '../../../domain/entities/RoutineAdjustmentRequest'
import type { AdjustmentRequestRepository } from '../../ports/AdjustmentRequestRepository'
import { GetOpenAdjustmentRequests } from './GetOpenAdjustmentRequests'

function request(id: number, state: AdjustmentRequestState): RoutineAdjustmentRequest {
  return {
    id,
    clientId: id,
    clientName: `Cliente ${id}`,
    routineId: id,
    routineName: `Rutina ${id}`,
    reason: null,
    state,
    date: '2026-12-10T00:00:00.000Z',
  }
}

class StubRepository implements AdjustmentRequestRepository {
  private readonly requests: RoutineAdjustmentRequest[]

  constructor(requests: RoutineAdjustmentRequest[]) {
    this.requests = requests
  }

  async getRequests(): Promise<RoutineAdjustmentRequest[]> {
    return this.requests
  }

  async updateState(): Promise<void> {}

  async applyAdjustment(): Promise<void> {}
}

const TRAINER_ID = 13

describe('GetOpenAdjustmentRequests', () => {
  it('conserva solo las solicitudes pendientes', async () => {
    const repository = new StubRepository([
      request(1, 'Pendiente'),
      request(2, 'En revisión'),
      request(3, 'Aplicado'),
      request(4, 'Rechazado'),
      request(5, 'Cancelada'),
    ])

    const requests = await new GetOpenAdjustmentRequests(repository).execute(TRAINER_ID)

    expect(requests.map((item) => item.id)).toEqual([1])
  })
})
