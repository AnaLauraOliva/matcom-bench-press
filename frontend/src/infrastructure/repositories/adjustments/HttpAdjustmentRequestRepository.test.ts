import { describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import { HttpAdjustmentRequestRepository } from './HttpAdjustmentRequestRepository'

describe('HttpAdjustmentRequestRepository', () => {
  it('consulta las solicitudes dirigidas al entrenador y las mapea', async () => {
    get.mockResolvedValue({
      data: {
        items: [
          {
            id: 2,
            clientId: 9,
            clientName: 'Light Yagami',
            trainerId: 6,
            trainerName: 'Satoru Gojo',
            routineId: 1,
            routineName: 'Fuerza cuerpo completo',
            reason: 'Siento demasiada carga en el último circuito',
            result: null,
            state: 'Pendiente',
            date: '2026-12-11T00:00:00.000Z',
            resolvedAt: null,
          },
        ],
        page: 1,
        limit: 100,
        total: 1,
        totalPages: 1,
      },
    })

    const requests = await new HttpAdjustmentRequestRepository().getRequests(6)

    expect(get).toHaveBeenCalledWith('/adjustment-requests', {
      params: { page: 1, limit: 100, trainerId: 6 },
    })
    expect(requests).toEqual([
      {
        id: 2,
        clientId: 9,
        clientName: 'Light Yagami',
        routineId: 1,
        routineName: 'Fuerza cuerpo completo',
        reason: 'Siento demasiada carga en el último circuito',
        state: 'Pendiente',
        date: '2026-12-11T00:00:00.000Z',
      },
    ])
  })
})
