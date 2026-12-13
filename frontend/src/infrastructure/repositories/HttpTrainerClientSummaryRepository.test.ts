import { describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../http/apiClient', () => ({ default: { get } }))

import { HttpTrainerClientSummaryRepository } from './HttpTrainerClientSummaryRepository'

const programs = [
  { id: 1, name: 'Fuerza' },
  { id: 2, name: 'Cardio' },
]

const clientPage = (
  items: { clientId: number; enrollment: { programId: number; state: string } | null }[],
  totalPages = 1,
) => ({ items, page: 1, limit: 100, total: items.length, totalPages })

const clientRoutines = (
  clientId: number,
  routines: { idCreator: number; assignmentState: string; programNames: string[] }[],
) => ({
  clientId,
  routines: routines.map((routine) => ({
    ...routine,
    id: 1,
    name: 'Rutina',
    date: '2026-12-01T00:00:00.000Z',
    creatorName: 'Entrenador',
    assignedClientsCount: 0,
    validation: { status: 'Aprobada' },
  })),
})

function mockBackend() {
  get.mockImplementation(
    (url: string, config?: { params?: { programId?: number; page?: number } }) => {
      if (url === '/clients') {
        const programId = config?.params?.programId
        const page = config?.params?.page

        if (programId === 1 && page === 1) {
          return Promise.resolve({
            data: clientPage(
              [
                { clientId: 9, enrollment: { programId: 1, state: 'Activo' } },
                { clientId: 10, enrollment: { programId: 1, state: 'Activo' } },
              ],
              2,
            ),
          })
        }
        if (programId === 1 && page === 2) {
          return Promise.resolve({
            data: clientPage(
              [{ clientId: 11, enrollment: { programId: 1, state: 'Activo' } }],
              2,
            ),
          })
        }
        if (programId === 2) {
          return Promise.resolve({
            data: clientPage([
              { clientId: 10, enrollment: { programId: 2, state: 'Activo' } },
            ]),
          })
        }
      }
      if (url === '/clients/9/routines') {
        return Promise.resolve({
          data: clientRoutines(9, [
            { idCreator: 6, assignmentState: 'Activo', programNames: ['Fuerza'] },
          ]),
        })
      }
      if (url === '/clients/10/routines') {
        return Promise.resolve({
          data: clientRoutines(10, [
            { idCreator: 6, assignmentState: 'Completado', programNames: ['Cardio'] },
          ]),
        })
      }
      if (url === '/clients/11/routines') {
        return Promise.resolve({ data: clientRoutines(11, []) })
      }
      if (url === '/request/routine_assignment') {
        return Promise.resolve({
          data: {
            requests: [
              { id: 1, clientId: 10 },
              { id: 2, clientId: 12 },
            ],
          },
        })
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    },
  )
}

describe('HttpTrainerClientSummaryRepository', () => {
  it('cruza inscripciones por programa, rutinas y solicitudes pendientes', async () => {
    mockBackend()

    const summary = await new HttpTrainerClientSummaryRepository().getSummary(6, programs)

    expect(summary).toEqual({ activeClientsInRoutines: 1, waitingClients: 3 })
    expect(get).toHaveBeenCalledWith('/clients', {
      params: { programId: 1, page: 1, limit: 100 },
    })
    expect(get).toHaveBeenCalledWith('/clients', {
      params: { programId: 1, page: 2, limit: 100 },
    })
    expect(get).toHaveBeenCalledWith('/clients', {
      params: { programId: 2, page: 1, limit: 100 },
    })
    expect(get).toHaveBeenCalledWith('/request/routine_assignment')
    expect(get.mock.calls.filter(([url]) => url === '/clients/10/routines')).toHaveLength(1)
  })
})
