import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn() }))
const fetchPdfFromApi = vi.hoisted(() => vi.fn())

vi.mock('../../http/apiClient', () => ({ default: api }))
vi.mock('../../http/downloadReportPdf', () => ({
  downloadReportPdf: fetchPdfFromApi,
}))

import {
  HttpAdminReportRepository,
  reportParams,
} from './HttpAdminReportRepository'

const PROGRAM = { id: 1, name: 'Hipertrofia' }

const routinePage = {
  program: PROGRAM,
  routines: [
    {
      routineId: 1,
      routineName: 'Rutina A',
      creatorId: 3,
      creatorName: 'Carlos Pérez',
      date: '2026-12-01',
      parameters: {
        strength: 4,
        cardio: 2,
        flexibility: 1,
        exercisesNumber: 8,
      },
    },
  ],
  total: 2,
  page: 1,
  limit: 100,
  totalPages: 2,
  summary: {
    total: 2,
    creatorsSummary: { 3: 2 },
    byMonth: [{ month: '2026-12', creatorsSummary: { 3: 2 } }],
  },
}

const validationPage = {
  validator: { id: 4, name: 'María González' },
  validations: [
    {
      validationId: 1,
      routineId: 1,
      routineName: 'Rutina A',
      programs: [PROGRAM],
      state: 'Aprobada',
      validationDate: '2026-12-02',
      observations: 'Correcta',
    },
  ],
  total: 1,
  page: 1,
  limit: 100,
  totalPages: 1,
  summary: {
    total: 1,
    approved: 1,
    rejected: 0,
    byMonth: [{ month: '2026-12', approved: 1, rejected: 0 }],
  },
}

describe('reportParams', () => {
  it('descarta los filtros vacíos', () => {
    expect(
      reportParams({
        dateFrom: '2026-12-01',
        dateTo: undefined,
        sortBy: '',
        programId: 1,
      }),
    ).toEqual({ dateFrom: '2026-12-01', programId: 1 })
  })
})

describe('HttpAdminReportRepository', () => {
  beforeEach(() => {
    api.get.mockReset()
    fetchPdfFromApi.mockReset()
  })

  it('pide solo jefes de sala y reúne todas sus páginas', async () => {
    api.get.mockImplementation((url: string, config: { params: { page: number } }) => {
      if (url !== '/trainers') return Promise.reject(new Error(`URL inesperada: ${url}`))
      return Promise.resolve({
        data: {
          items: [
            {
              trainerId: config.params.page === 1 ? 4 : 5,
              name: config.params.page === 1 ? 'María' : 'Satoru',
              isHeadTrainer: true,
            },
          ],
          totalPages: 2,
        },
      })
    })

    const validators = await new HttpAdminReportRepository().getValidators()

    expect(api.get).toHaveBeenCalledWith('/trainers', {
      params: { page: 1, limit: 100, isHeadTrainer: true },
    })
    expect(api.get).toHaveBeenCalledWith('/trainers', {
      params: { page: 2, limit: 100, isHeadTrainer: true },
    })
    expect(validators).toEqual([
      { id: 4, name: 'María' },
      { id: 5, name: 'Satoru' },
    ])
  })

  it('pide clientes desde /users?role=CLIENT y los ordena por nombre', async () => {
    api.get.mockResolvedValue({
      data: {
        items: [
          { idUser: 15, name: 'Sofía Herrera' },
          { idUser: 9, name: 'Ana Pérez' },
        ],
        totalPages: 1,
      },
    })

    const clients = await new HttpAdminReportRepository().getClients()

    expect(api.get).toHaveBeenCalledWith('/users', {
      params: { page: 1, limit: 100, role: 'CLIENT' },
    })
    expect(clients.map((c) => c.name)).toEqual(['Ana Pérez', 'Sofía Herrera'])
  })

  it('consulta el reporte general de progreso en /report/progress', async () => {
    const progressData = {
      client: null,
      summary: {
        sessions: 4,
        totalMinutes: 180,
        averageDurationMinutes: 45,
        averageCompletionRate: 85,
        completedExercises: 12,
        executedExercises: 14,
        totalRoutineExercises: 14,
        firstSessionDate: '2026-10-01T00:00:00.000Z',
        lastSessionDate: '2026-10-15T00:00:00.000Z',
      },
      byProgram: [],
      byMonth: [],
      byRoutine: [],
      byClient: [],
      recentSessions: [],
    }
    api.get.mockResolvedValue({ data: progressData })

    const report = await new HttpAdminReportRepository().getProgressReport({
      clientId: 9,
      programId: 1,
      dateFrom: '2026-10-01',
    })

    expect(api.get).toHaveBeenCalledWith('/report/progress', {
      params: {
        clientId: 9,
        programId: 1,
        dateFrom: '2026-10-01',
        recentLimit: 50,
      },
    })
    expect(report.summary.sessions).toBe(4)
  })

  it('delega la descarga de PDF a fetchPdfFromApi para cada tipo de reporte', async () => {
    const repository = new HttpAdminReportRepository()

    await repository.downloadReportPdf(
      {
        tab: 'progress',
        filters: { clientId: 9, dateFrom: '2026-10-01' },
      },
      'MatCom-Progreso',
    )
    await repository.downloadReportPdf(
      { tab: 'comparison', ids: [1, 2, 3] },
      'MatCom-Comparacion',
    )

    expect(fetchPdfFromApi).toHaveBeenCalledWith(
      '/report/progress',
      { clientId: 9, dateFrom: '2026-10-01', recentLimit: 50 },
      'MatCom-Progreso',
    )
    expect(fetchPdfFromApi).toHaveBeenCalledWith(
      '/routines/comparison',
      { ids: '1,2,3' },
      'MatCom-Comparacion',
    )
  })

  it('combina las páginas del reporte de rutinas generadas', async () => {
    api.get.mockImplementation((url: string, config: { params: { page: number } }) => {
      if (url !== '/report/routine') return Promise.reject(new Error(`URL inesperada: ${url}`))
      return Promise.resolve({
        data: {
          ...routinePage,
          page: config.params.page,
          routines: [
            {
              ...routinePage.routines[0],
              routineId: config.params.page === 1 ? 1 : 2,
            },
          ],
        },
      })
    })

    const report = await new HttpAdminReportRepository().getGeneratedRoutines(1, {
      dateFrom: '2026-12-01',
    })

    expect(api.get).toHaveBeenCalledWith('/report/routine', {
      params: {
        programId: 1,
        dateFrom: '2026-12-01',
        page: 1,
        limit: 100,
      },
    })
    expect(api.get).toHaveBeenCalledWith('/report/routine', {
      params: {
        programId: 1,
        dateFrom: '2026-12-01',
        page: 2,
        limit: 100,
      },
    })
    expect(report.routines.map((row) => row.routineId)).toEqual([1, 2])
    expect(report.total).toBe(2)
  })

  it('consulta las validaciones por revisor con sus filtros y tolera revisor sin nombre', async () => {
    api.get.mockResolvedValue({
      data: {
        ...validationPage,
        validator: { id: 4, name: null },
      },
    })

    const report = await new HttpAdminReportRepository().getValidations(4, {
      state: 'Aprobada',
    })

    expect(api.get).toHaveBeenCalledWith('/validators/4/routines', {
      params: { state: 'Aprobada', page: 1, limit: 100 },
    })
    expect(report.validator.name).toBeNull()
    expect(report.summary.approved).toBe(1)
  })

  it('propaga el mensaje del backend', async () => {
    api.get.mockRejectedValue(
      Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: { data: { error: { message: 'Sin permisos sobre el programa.' } } },
      }),
    )

    await expect(
      new HttpAdminReportRepository().getTopExercises(1),
    ).rejects.toThrow('Sin permisos sobre el programa.')
  })

  it('usa un mensaje local cuando no hay mensaje remoto', async () => {
    api.get.mockRejectedValue(new Error('sin mensaje remoto'))

    await expect(
      new HttpAdminReportRepository().getTopExercises(1),
    ).rejects.toThrow('sin mensaje remoto')
  })
})