import { describe, expect, it, vi } from 'vitest'

const { get, post, delete: del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('../http/apiClient', () => ({ default: { get, post, delete: del } }))

import { HttpRoutineAssignmentRepository } from './HttpRoutineAssignmentRepository'

const clientPage = (
  items: {
    clientId: number
    name: string
    location: { locationId: number; name: string }
    enrollment: { programId: number; state: string; registrationDate: string } | null
  }[],
  totalPages = 1,
) => ({ items, page: 1, limit: 100, total: items.length, totalPages })

const assignedRoutine = (
  id: number,
  programNames: string[],
  assignmentState: string,
) => ({
  id,
  name: `Rutina ${id}`,
  date: '2026-12-01T00:00:00.000Z',
  idCreator: 13,
  creatorName: 'Rafael Duarte',
  programNames,
  assignedClientsCount: 1,
  validation: { status: 'Aprobada' },
  assignmentState,
})

function mockBackend() {
  get.mockImplementation(
    (url: string, config?: { params?: { programId?: number; page?: number } }) => {
      if (url === '/programs') {
        return Promise.resolve({
          data: {
            programs: [
              {
                programId: 4,
                name: 'Fuerza avanzada',
                active: true,
                objective: 'Fuerza',
                description: 'Bloque avanzado',
                routineCount: 4,
                enrolledClientsCount: 3,
                attends: true,
              },
              {
                programId: 1,
                name: 'Hipertrofia inicial',
                active: true,
                objective: 'Hipertrofia',
                description: 'Iniciación',
                routineCount: 3,
                enrolledClientsCount: 3,
                attends: false,
              },
            ],
            page: 1,
            limit: 100,
            total: 2,
            totalPages: 1,
          },
        })
      }
      if (url === '/clients') {
        const programId = config?.params?.programId

        if (programId === 4) {
          return Promise.resolve({
            data: clientPage([
              {
                clientId: 15,
                name: 'Carlos Rivas',
                location: { locationId: 4, name: 'Sede Norte' },
                enrollment: {
                  programId: 4,
                  state: 'Activo',
                  registrationDate: '2026-09-01T00:00:00.000Z',
                },
              },
              {
                clientId: 16,
                name: 'Mariana Pérez',
                location: { locationId: 3, name: 'Sede Oeste' },
                enrollment: {
                  programId: 4,
                  state: 'Activo',
                  registrationDate: '2026-09-05T00:00:00.000Z',
                },
              },
              {
                clientId: 19,
                name: 'Héctor Salas',
                location: { locationId: 1, name: 'Sede Centro' },
                enrollment: {
                  programId: 4,
                  state: 'Completado',
                  registrationDate: '2026-08-20T00:00:00.000Z',
                },
              },
            ]),
          })
        }
      }
      if (url === '/request/routine_assignment') {
        return Promise.resolve({
          data: {
            requests: [
              {
                id: 7,
                clientId: 15,
                clientName: 'Carlos Rivas',
                routineId: 4,
                routineName: 'Rutina 4',
                date: '2026-12-10T00:00:00.000Z',
                type: 'ASIGNAR',
              },
            ],
          },
        })
      }
      if (url === '/clients/15/routines') {
        return Promise.resolve({
          data: { clientId: 15, routines: [] },
        })
      }
      if (url === '/clients/16/routines') {
        return Promise.resolve({
          data: {
            clientId: 16,
            routines: [
              assignedRoutine(4, ['Fuerza avanzada'], 'Activo'),
              assignedRoutine(6, ['Rehabilitación y movilidad'], 'Activo'),
            ],
          },
        })
      }
      if (url === '/clients/19/routines') {
        return Promise.resolve({
          data: {
            clientId: 19,
            routines: [assignedRoutine(9, ['Fuerza avanzada'], 'Completado')],
          },
        })
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    },
  )

  post.mockResolvedValue({ data: {} })
  del.mockResolvedValue({ data: {} })
}

describe('HttpRoutineAssignmentRepository', () => {
  it('cruza inscripciones y rutinas solo de los programas que atiende', async () => {
    mockBackend()

    const enrollments = await new HttpRoutineAssignmentRepository().getEnrollments()

    expect(enrollments).toEqual([
      {
        clientId: 15,
        clientName: 'Carlos Rivas',
        locationName: 'Sede Norte',
        programId: 4,
        programName: 'Fuerza avanzada',
        enrollmentDate: '2026-09-01T00:00:00.000Z',
        state: 'Activo',
        routineIds: [],
        awaitingNewRoutine: true,
      },
      {
        clientId: 16,
        clientName: 'Mariana Pérez',
        locationName: 'Sede Oeste',
        programId: 4,
        programName: 'Fuerza avanzada',
        enrollmentDate: '2026-09-05T00:00:00.000Z',
        state: 'Activo',
        routineIds: [4],
        awaitingNewRoutine: false,
      },
      {
        clientId: 19,
        clientName: 'Héctor Salas',
        locationName: 'Sede Centro',
        programId: 4,
        programName: 'Fuerza avanzada',
        enrollmentDate: '2026-08-20T00:00:00.000Z',
        state: 'Completado',
        routineIds: [9],
        awaitingNewRoutine: false,
      },
    ])
    expect(get).toHaveBeenCalledWith('/clients', {
      params: { programId: 4, page: 1, limit: 100 },
    })
    expect(get).not.toHaveBeenCalledWith('/clients', {
      params: { programId: 1, page: 1, limit: 100 },
    })
  })

  it('considera en espera solo las inscripciones activas sin rutina del programa', async () => {
    mockBackend()

    const pending = await new HttpRoutineAssignmentRepository().getPending()

    expect(pending).toEqual([
      {
        clientId: 15,
        clientName: 'Carlos Rivas',
        locationName: 'Sede Norte',
        programId: 4,
        programName: 'Fuerza avanzada',
        enrollmentDate: '2026-09-01T00:00:00.000Z',
      },
    ])
  })

  it('asigna la rutina al cliente con POST /routines/:id/assignments', async () => {
    mockBackend()

    await new HttpRoutineAssignmentRepository().assign({
      clientId: 15,
      routineId: 4,
      programId: 4,
    })

    expect(post).toHaveBeenCalledWith('/routines/4/assignments', { clientId: 15 })
  })

  it('lista las solicitudes pendientes de rutina', async () => {
    mockBackend()

    const requests = await new HttpRoutineAssignmentRepository().getRequests()

    expect(requests).toEqual([
      {
        id: 7,
        clientId: 15,
        clientName: 'Carlos Rivas',
        routineId: 4,
        routineName: 'Rutina 4',
        date: '2026-12-10T00:00:00.000Z',
        type: 'ASIGNAR',
      },
    ])
  })

  it('rechaza una solicitud con DELETE /request/routine_assignment/:id', async () => {
    mockBackend()

    await new HttpRoutineAssignmentRepository().rejectRequest(7)

    expect(del).toHaveBeenCalledWith('/request/routine_assignment/7')
  })
})
