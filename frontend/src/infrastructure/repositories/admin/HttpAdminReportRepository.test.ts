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
  summary: {},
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
  summary: { approved: 1, rejected: 0 },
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

  it('consulta las validaciones por revisor con sus filtros', async () => {
    api.get.mockResolvedValue({ data: validationPage })

    const report = await new HttpAdminReportRepository().getValidations(4, {
      state: 'Aprobada',
    })

    expect(api.get).toHaveBeenCalledWith('/validators/4/routines', {
      params: { state: 'Aprobada', page: 1, limit: 100 },
    })
    expect(report.summary).toEqual({ approved: 1, rejected: 0 })
  })

  it('envía los filtros de fecha a los reportes de desempeño', async () => {
    api.get.mockResolvedValue({ data: {} })
    const repository = new HttpAdminReportRepository()

    await repository.getRoutinePerformance({ routineId: 7, dateFrom: '2026-12-01' })
    await repository.getIntensityPerformance({ programId: 1 })
    await repository.getExerciseAbandonment({ programId: 1 })
    await repository.getAdjustmentPerformance({ programId: 1 })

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
  })

  it('usa los endpoints de ranking, comparación y top de ejercicios', async () => {
    api.get.mockResolvedValue({ data: {} })
    const repository = new HttpAdminReportRepository()

    await repository.getTopExercises(1)
    await repository.getRoutineComparison([2, 3, 4])

    expect(api.get).toHaveBeenCalledWith('/programs/1/top-exercises', {
      params: {},
    })
    expect(api.get).toHaveBeenCalledWith('/routines/comparison', {
      params: { ids: '2,3,4' },
    })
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
