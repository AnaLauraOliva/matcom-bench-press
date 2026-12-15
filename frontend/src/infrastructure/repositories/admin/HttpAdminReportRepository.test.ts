import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: api }))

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

  it('preserva los shapes reales de los reportes de desempeño, abandono y ajustes', async () => {
    const routinePerformancePayload = {
      summary: {
        totalRoutines: 1,
        totalSessions: 0,
        totalClients: 0,
        averageCompletionRate: null,
        byIntensity: [
          {
            intensity: 'BAJA',
            level: 1,
            plannedExecutions: 0,
            completedExecutions: 0,
            completionRate: null,
          },
        ],
      },
      routines: [
        {
          routineId: 7,
          routineName: 'Rutina sin sesiones',
          programs: [PROGRAM],
          sessions: 0,
          clientCount: 0,
          exerciseCount: 3,
          plannedExercises: 0,
          completedExercises: 0,
          averageCompletionRate: null,
        },
      ],
      comparison: [],
    }
    const intensityPayload = {
      programs: [
        {
          programId: 1,
          programName: 'Hipertrofia',
          sessions: 0,
          clients: 0,
          correlation: {
            coefficient: null,
            strength: null,
            direction: null,
            dataPoints: 0,
            explanation: 'Datos insuficientes.',
          },
          byIntensity: [
            {
              intensity: 'BAJA',
              level: 1,
              clients: 0,
              plannedExercises: 0,
              completedExercises: 0,
              averagePerformance: null,
            },
          ],
          points: [],
        },
      ],
      comparison: [
        {
          programId: 1,
          programName: 'Hipertrofia',
          coefficient: null,
          strength: null,
          clients: 0,
          sessions: 0,
        },
      ],
    }
    const abandonmentPayload = {
      generatedAt: '2026-12-13T10:00:00.000Z',
      period: { months: 1, cutoffDate: '2026-11-13T00:00:00.000Z' },
      summary: {
        exercisesAnalyzed: 1,
        assignments: 2,
        abandonedAssignments: 1,
        abandonmentRate: 50,
      },
      exercises: [
        {
          rank: 1,
          exerciseId: 7,
          name: 'Burpee',
          creator: { id: 7, name: 'Anthony Stark' },
          programs: [PROGRAM],
          assignedClients: 2,
          abandonedClients: 1,
          abandonmentRate: 50,
        },
      ],
    }
    const adjustmentPayload = {
      rows: [
        {
          clientId: 9,
          clientName: 'Light Yagami',
          locationId: 1,
          locationName: 'Sede Centro',
          programId: 1,
          programName: 'Hipertrofia',
          adjustmentRequests: 1,
          clientSessions: 0,
          clientAverage: null,
          locationSessions: 0,
          locationAverage: null,
          difference: null,
          status: 'SIN_DATOS',
        },
      ],
      byLocationProgram: [],
      summary: { total: 1, above: 0, equal: 0, below: 0, noData: 1 },
    }

    api.get.mockImplementation((url: string) => {
      if (url === '/report/routine-performance') {
        return Promise.resolve({ data: routinePerformancePayload })
      }
      if (url === '/report/intensity-performance') {
        return Promise.resolve({ data: intensityPayload })
      }
      if (url === '/report/exercise-abandonment') {
        return Promise.resolve({ data: abandonmentPayload })
      }
      if (url === '/report/adjustment-performance') {
        return Promise.resolve({ data: adjustmentPayload })
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const repository = new HttpAdminReportRepository()

    const routinePerf = await repository.getRoutinePerformance({
      routineId: 7,
      dateFrom: '2026-12-01',
    })
    const intensityPerf = await repository.getIntensityPerformance({
      programId: 1,
    })
    const abandonment = await repository.getExerciseAbandonment({
      programId: 1,
    })
    const adjustmentPerf = await repository.getAdjustmentPerformance({
      programId: 1,
    })

    expect(api.get).toHaveBeenCalledWith('/report/routine-performance', {
      params: { routineId: 7, dateFrom: '2026-12-01' },
    })
    expect(api.get).toHaveBeenCalledWith('/report/intensity-performance', {
      params: { programId: 1 },
    })
    expect(api.get).toHaveBeenCalledWith('/report/exercise-abandonment', {
      params: { programId: 1 },
    })
    expect(api.get).toHaveBeenCalledWith('/report/adjustment-performance', {
      params: { programId: 1 },
    })

    expect(routinePerf.routines[0].averageCompletionRate).toBeNull()
    expect(intensityPerf.programs[0].correlation.strength).toBeNull()
    expect(abandonment.exercises[0].creator.name).toBe('Anthony Stark')
    expect(adjustmentPerf.rows[0].difference).toBeNull()
  })

  it('usa los endpoints de ranking, comparación y top de ejercicios con su shape real', async () => {
    const topExercisesPayload = {
      program: {
        programId: 1,
        name: 'Hipertrofia',
        description: 'Ganancia muscular',
        objective: 'Hipertrofia',
        active: true,
        routineCount: 4,
        enrolledClientsCount: 8,
        attends: false,
      },
      totalFinalRoutines: 4,
      exercises: [],
      byIntensity: [],
      byMuscleGroup: [],
      summary: {
        totalFinalRoutines: 4,
        distinctExercises: 0,
        totalUses: 0,
        usageByIntensity: [],
        usageByMuscleGroup: [],
      },
    }
    const comparisonPayload = {
      routines: [],
      comparison: { balanceRanking: [] },
    }

    api.get.mockImplementation((url: string) => {
      if (url === '/programs/1/top-exercises') {
        return Promise.resolve({ data: topExercisesPayload })
      }
      if (url === '/routines/comparison') {
        return Promise.resolve({ data: comparisonPayload })
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`))
    })

    const repository = new HttpAdminReportRepository()

    const top = await repository.getTopExercises(1)
    const compared = await repository.getRoutineComparison([2, 3, 4])

    expect(api.get).toHaveBeenCalledWith('/programs/1/top-exercises', {
      params: {},
    })
    expect(api.get).toHaveBeenCalledWith('/routines/comparison', {
      params: { ids: '2,3,4' },
    })
    expect(top.program.programId).toBe(1)
    expect(compared.comparison.balanceRanking).toEqual([])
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