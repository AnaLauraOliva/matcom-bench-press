import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('../../http/apiClient', () => ({ default: api }))

import { HttpClientRepository } from './HttpClientRepository'

describe('HttpClientRepository', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
    api.patch.mockReset()
    api.delete.mockReset()
  })

  const apiEnrollmentRequest = {
    id: 101,
    clientId: 9,
    clientName: 'Light Yagami',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    date: '2026-10-15T00:00:00.000Z',
    type: 'ASIGNAR',
  }

  const mappedEnrollmentRequest = {
    id: 101,
    clientId: 9,
    clientName: 'Light Yagami',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    date: '2026-10-15',
    type: 'ASIGNAR',
  }

  it('determina la rutina activa según active y assignmentState del backend, no por index === 0', async () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/routines') {
        return Promise.resolve({
          data: {
            routines: [
              {
                id: 4,
                name: 'Fuerza avanzada — bloque A',
                date: '2026-09-01T00:00:00.000Z',
                idCreator: 12,
                creatorName: 'Marta Sánchez',
                creatorSpecialty: 'Fuerza',
                programNames: ['Fuerza avanzada'],
                assignedClientsCount: 3,
                assignmentState: 'Inactivo',
                active: false,
                validation: { status: 'Aprobada' },
              },
              {
                id: 9,
                name: 'Fuerza avanzada — ajuste rodilla',
                date: '2026-10-17T00:00:00.000Z',
                idCreator: 12,
                creatorName: 'Marta Sánchez',
                creatorSpecialty: 'Fuerza',
                programNames: ['Fuerza avanzada'],
                assignedClientsCount: 1,
                assignmentState: 'Activo',
                active: true,
                validation: { status: 'Aprobada' },
              },
            ],
            page: 1,
            limit: 100,
            total: 2,
            totalPages: 1,
          },
        })
      }

      if (url === '/routines/4' || url === '/routines/9') {
        return Promise.resolve({
          data: {
            routine: {
              id: url === '/routines/4' ? 4 : 9,
              name: 'Rutina',
              date: '2026-10-17T00:00:00.000Z',
              idCreator: 12,
              creatorName: 'Marta Sánchez',
              programNames: ['Fuerza avanzada'],
              assignedClientsCount: 1,
              validation: { status: 'Aprobada' },
              blocks: [],
              hasStructure: true,
              structureVersion: 1,
            },
          },
        })
      }

      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const routines = await new HttpClientRepository().getRoutines()

    expect(routines[0]).toMatchObject({
      id: 4,
      isActive: false,
      assignmentState: 'Inactivo',
    })
    expect(routines[1]).toMatchObject({
      id: 9,
      isActive: true,
      assignmentState: 'Activo',
    })
  })

  it('consulta el historial de sesiones en GET /sessions y registra en POST /sessions', async () => {
    const sampleApiSession = {
      id: 12,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      date: '2026-12-14T00:00:00.000Z',
      durationMinutes: 55,
      observations: 'Buena sesión',
      exercises: [
        {
          exerciseId: 1,
          exerciseName: 'Press de banca',
          completed: true,
          notes: null,
        },
      ],
      executedExercisesCount: 1,
      completedExercisesCount: 1,
      totalRoutineExercises: 1,
      completionRate: 100,
    }

    api.get.mockResolvedValue({
      data: {
        items: [sampleApiSession],
        page: 1,
        limit: 100,
        total: 1,
        totalPages: 1,
      },
    })
    api.post.mockResolvedValue({ data: { session: sampleApiSession } })

    const repository = new HttpClientRepository()
    const sessions = await repository.getSessions(9)

    expect(api.get).toHaveBeenCalledWith('/sessions', {
      params: { clientId: 9, page: 1, limit: 100 },
    })
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.executedAt).toBe('2026-12-14')

    const created = await repository.logSession(9, {
      routineId: 1,
      durationMinutes: 55,
      overallNotes: '  Buena sesión  ',
      exerciseResults: [
        {
          exerciseId: 1,
          exerciseName: 'Press de banca',
          intensity: 'Alto',
          completed: true,
        },
      ],
    })

    expect(api.post).toHaveBeenCalledWith('/sessions', {
      routineId: 1,
      durationMinutes: 55,
      observations: 'Buena sesión',
      exercises: [{ exerciseId: 1, completed: true }],
    })
    expect(created.id).toBe(12)
    expect(created.completionRate).toBe(100)
  })

  it('consulta el progreso real en /report/progress, /report/routine-performance y /sessions', async () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/report/progress') {
        return Promise.resolve({
          data: {
            client: { id: 9, name: 'Light Yagami' },
            summary: {
              sessions: 1,
              totalMinutes: 60,
              averageDurationMinutes: 60,
              averageCompletionRate: 80,
              completedExercises: 4,
              executedExercises: 5,
              totalRoutineExercises: 5,
              firstSessionDate: '2026-10-19T00:00:00.000Z',
              lastSessionDate: '2026-10-19T00:00:00.000Z',
            },
            byProgram: [
              {
                programId: 1,
                programName: 'Hipertrofia inicial',
                sessions: 1,
                totalMinutes: 60,
                averageDurationMinutes: 60,
                averageCompletionRate: 80,
                completedExercises: 4,
                executedExercises: 5,
                totalRoutineExercises: 5,
                firstSessionDate: '2026-10-19T00:00:00.000Z',
                lastSessionDate: '2026-10-19T00:00:00.000Z',
              },
            ],
            recentSessions: [
              {
                id: 3,
                clientId: 9,
                clientName: 'Light Yagami',
                routineId: 1,
                routineName: 'Fuerza cuerpo completo',
                date: '2026-10-19T00:00:00.000Z',
                durationMinutes: 60,
                completionRate: 80,
                executedExercises: 5,
                completedExercises: 4,
                totalRoutineExercises: 5,
              },
            ],
          },
        })
      }

      if (url === '/report/routine-performance') {
        return Promise.resolve({
          data: {
            summary: {
              totalRoutines: 1,
              totalSessions: 1,
              totalClients: 1,
              averageCompletionRate: 80,
              byIntensity: [
                {
                  intensity: 'BAJA',
                  level: 1,
                  plannedExecutions: 1,
                  completedExecutions: 1,
                  completionRate: 100,
                },
                {
                  intensity: 'MEDIA',
                  level: 2,
                  plannedExecutions: 2,
                  completedExecutions: 2,
                  completionRate: 100,
                },
                {
                  intensity: 'ALTA',
                  level: 3,
                  plannedExecutions: 2,
                  completedExecutions: 1,
                  completionRate: 50,
                },
              ],
            },
          },
        })
      }

      if (url === '/sessions') {
        return Promise.resolve({
          data: {
            items: [
              {
                id: 3,
                clientId: 9,
                clientName: 'Light Yagami',
                routineId: 1,
                routineName: 'Fuerza cuerpo completo',
                programs: [{ id: 1, name: 'Hipertrofia inicial' }],
                date: '2026-10-19T00:00:00.000Z',
                durationMinutes: 60,
                observations: null,
                exercises: [],
                executedExercisesCount: 5,
                completedExercisesCount: 4,
                totalRoutineExercises: 5,
                completionRate: 80,
              },
            ],
            page: 1,
            limit: 50,
            total: 1,
            totalPages: 1,
          },
        })
      }

      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const report = await new HttpClientRepository().getProgressReport(9, 1, 1)

    expect(api.get).toHaveBeenCalledWith('/report/progress', {
      params: { clientId: 9, programId: 1, routineId: 1, recentLimit: 50 },
    })
    expect(api.get).toHaveBeenCalledWith('/report/routine-performance', {
      params: { clientId: 9, programId: 1, routineId: 1 },
    })
    expect(report).toEqual({
      totalSessions: 1,
      averageCompletionRate: 80,
      totalMinutes: 60,
      byIntensity: [
        {
          intensity: 'Bajo',
          totalExercises: 1,
          completedExercises: 1,
          completionRate: 100,
        },
        {
          intensity: 'Medio',
          totalExercises: 2,
          completedExercises: 2,
          completionRate: 100,
        },
        {
          intensity: 'Alto',
          totalExercises: 2,
          completedExercises: 1,
          completionRate: 50,
        },
      ],
      history: [
        {
          sessionId: 3,
          executedAt: '2026-10-19',
          routineName: 'Fuerza cuerpo completo',
          programName: 'Hipertrofia inicial',
          durationMinutes: 60,
          completedCount: 4,
          totalCount: 5,
          completionRate: 80,
        },
      ],
    })
  })

  it('envía el rango de fechas a todos los endpoints del reporte de progreso', async () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/report/progress') {
        return Promise.resolve({
          data: {
            client: { id: 9, name: 'Light Yagami' },
            summary: {
              sessions: 0,
              totalMinutes: 0,
              averageDurationMinutes: 0,
              averageCompletionRate: 0,
              completedExercises: 0,
              executedExercises: 0,
              totalRoutineExercises: 0,
              firstSessionDate: null,
              lastSessionDate: null,
            },
            byProgram: [],
            recentSessions: [],
          },
        })
      }
      if (url === '/report/routine-performance') {
        return Promise.resolve({ data: { summary: { byIntensity: [] } } })
      }
      if (url === '/sessions') {
        return Promise.resolve({ data: { items: [] } })
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const report = await new HttpClientRepository().getProgressReport(
      9,
      undefined,
      undefined,
      '2026-10-01',
      '2026-10-15',
    )

    const expectedFilters = {
      clientId: 9,
      dateFrom: '2026-10-01',
      dateTo: '2026-10-15',
    }
    expect(api.get).toHaveBeenCalledWith('/report/progress', {
      params: { ...expectedFilters, recentLimit: 50 },
    })
    expect(api.get).toHaveBeenCalledWith('/report/routine-performance', {
      params: expectedFilters,
    })
    expect(api.get).toHaveBeenCalledWith('/sessions', {
      params: { ...expectedFilters, page: 1, limit: 50 },
    })
    expect(report.totalSessions).toBe(0)
  })

  it('carga todas las páginas del catálogo de programas y lo mapea al dominio', async () => {
    const apiProgram = {
      programId: 1,
      name: 'Hipertrofia inicial',
      active: true,
      objective: 'Aumentar fuerza',
      description: 'Programa de fuerza progresiva.',
      routineCount: 2,
      enrolledClientsCount: 10,
      attends: false,
    }

    api.get.mockImplementation(
      (url: string, config?: { params?: { page?: number } }) => {
        if (url === '/programs') {
          const page = config?.params?.page ?? 1
          return Promise.resolve({
            data: {
              programs: [
                page === 1
                  ? apiProgram
                  : {
                      ...apiProgram,
                      programId: 3,
                      name: 'Movilidad y Bienestar',
                    },
              ],
              page,
              limit: 100,
              total: 2,
              totalPages: 2,
            },
          })
        }
        return Promise.reject(new Error(`URL inesperada: ${url}`))
      },
    )

    const programs = await new HttpClientRepository().getGymPrograms()

    expect(api.get).toHaveBeenCalledWith('/programs', {
      params: { page: 1, limit: 100 },
    })
    expect(api.get).toHaveBeenCalledWith('/programs', {
      params: { page: 2, limit: 100 },
    })
    expect(programs).toEqual([
      {
        programId: 1,
        name: 'Hipertrofia inicial',
        objective: 'Aumentar fuerza',
        description: 'Programa de fuerza progresiva.',
        active: true,
        routineCount: 2,
        enrolledClientsCount: 10,
      },
      {
        programId: 3,
        name: 'Movilidad y Bienestar',
        objective: 'Aumentar fuerza',
        description: 'Programa de fuerza progresiva.',
        active: true,
        routineCount: 2,
        enrolledClientsCount: 10,
      },
    ])
  })

  it('gestiona solicitudes de inscripción con los endpoints de training_program', async () => {
    api.get.mockResolvedValue({
      data: { requests: [apiEnrollmentRequest] },
    })
    api.post.mockResolvedValue({ data: { request: apiEnrollmentRequest } })
    api.patch.mockResolvedValue({
      data: { request: { ...apiEnrollmentRequest, type: 'DESASIGNAR' } },
    })
    api.delete.mockResolvedValue({ status: 204 })

    const repository = new HttpClientRepository()

    expect(await repository.getEnrollmentRequests()).toEqual([
      mappedEnrollmentRequest,
    ])
    expect(api.get).toHaveBeenCalledWith('/request/training_program')

    expect(await repository.requestProgramEnrollment(9, 3)).toEqual(
      mappedEnrollmentRequest,
    )
    expect(api.post).toHaveBeenCalledWith('/request/training_program', {
      clientId: 9,
      programId: 3,
    })

    expect(
      await repository.requestProgramStateChange(9, 3, 'Inactivo'),
    ).toEqual({ ...mappedEnrollmentRequest, type: 'DESASIGNAR' })
    expect(api.patch).toHaveBeenCalledWith('/clients/9/programs/3', {
      state: 'Inactivo',
    })

    await repository.cancelEnrollmentRequest(101)
    expect(api.delete).toHaveBeenCalledWith('/request/training_program/101')
  })

  it('gestiona rutinas disponibles y solicitudes de asignación de rutina', async () => {
    const apiAssignmentRequest = {
      id: 55,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 5,
      routineName: 'Fuerza avanzada',
      date: '2026-10-16T00:00:00.000Z',
      type: 'ASIGNAR',
    }

    api.get.mockImplementation(
      (url: string, config?: { params?: { assignment?: string } }) => {
        if (url === '/programs/1/routines') {
          expect(config?.params).toEqual({
            assignment: 'not_assigned',
            validationStatus: 'Aprobada',
            page: 1,
            limit: 100,
          })
          return Promise.resolve({
            data: {
              program: {
                programId: 1,
                name: 'Hipertrofia inicial',
                active: true,
                objective: 'Fuerza',
                description: 'Programa de fuerza',
                routineCount: 2,
                enrolledClientsCount: 10,
                attends: false,
              },
              routines: [
                {
                  id: 5,
                  name: 'Fuerza avanzada',
                  date: '2026-10-16T00:00:00.000Z',
                  validation: { status: 'Aprobada' },
                  programNames: ['Hipertrofia inicial'],
                },
              ],
              total: 1,
              page: 1,
              limit: 100,
              totalPages: 1,
            },
          })
        }
        if (url === '/request/routine_assignment') {
          return Promise.resolve({ data: { requests: [apiAssignmentRequest] } })
        }
        return Promise.reject(new Error(`URL inesperada: ${url}`))
      },
    )
    api.post.mockResolvedValue({ data: { request: apiAssignmentRequest } })
    api.delete.mockResolvedValue({ status: 204 })

    const repository = new HttpClientRepository()

    expect(await repository.getAvailableRoutinesForProgram(1)).toEqual([
      {
        id: 5,
        name: 'Fuerza avanzada',
        programId: 1,
        programName: 'Hipertrofia inicial',
      },
    ])

    expect(await repository.getRoutineAssignmentRequests()).toEqual([
      {
        id: 55,
        clientId: 9,
        clientName: 'Light Yagami',
        routineId: 5,
        routineName: 'Fuerza avanzada',
        date: '2026-10-16',
        type: 'ASIGNAR',
      },
    ])

    expect(await repository.requestRoutineAssignment(9, 5)).toEqual({
      id: 55,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 5,
      routineName: 'Fuerza avanzada',
      date: '2026-10-16',
      type: 'ASIGNAR',
    })
    expect(api.post).toHaveBeenCalledWith('/request/routine_assignment', {
      clientId: 9,
      routineId: 5,
    })

    await repository.cancelRoutineAssignmentRequest(55)
    expect(api.delete).toHaveBeenCalledWith('/request/routine_assignment/55')
  })

  it('carga el reporte RF-28 de abandono de ejercicios y filtra por programa', async () => {
    api.get.mockResolvedValue({
      data: {
        generatedAt: '2026-12-15T10:00:00.000Z',
        period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
        summary: {
          exercisesAnalyzed: 1,
          assignments: 5,
          abandonedAssignments: 3,
          abandonmentRate: 60,
        },
        exercises: [
          {
            rank: 1,
            exerciseId: 1,
            name: 'Press de banca',
            creator: { id: 6, name: 'Satoru Gojo' },
            programs: [{ id: 1, name: 'Hipertrofia inicial' }],
            assignedClients: 5,
            abandonedClients: 3,
            abandonmentRate: 60,
          },
        ],
      },
    })

    const repository = new HttpClientRepository()

    expect(await repository.getExerciseAbandonmentReport()).toMatchObject({
      period: { cutoffDate: '2026-11-15' },
      summary: { abandonmentRate: 60 },
    })
    expect(api.get).toHaveBeenCalledWith('/report/exercise-abandonment', {
      params: {},
    })

    await repository.getExerciseAbandonmentReport(3)
    expect(api.get).toHaveBeenLastCalledWith(
      '/report/exercise-abandonment',
      { params: { programId: 3 } },
    )
  })
})