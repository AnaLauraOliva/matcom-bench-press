import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getValidators: vi.fn(),
  getGeneratedRoutines: vi.fn(),
  getTopExercises: vi.fn(),
  getValidations: vi.fn(),
  getRoutinePerformance: vi.fn(),
  getRoutineComparison: vi.fn(),
  getIntensityPerformance: vi.fn(),
  getExerciseAbandonment: vi.fn(),
  getAdjustmentPerformance: vi.fn(),
  getPrograms: vi.fn(),
  getRoutines: vi.fn(),
}))

vi.mock('../../../infrastructure/repositories/admin/adminReportRepositoryFactory', () => ({
  createAdminReportRepository: () => ({
    getValidators: mocks.getValidators,
    getGeneratedRoutines: mocks.getGeneratedRoutines,
    getTopExercises: mocks.getTopExercises,
    getValidations: mocks.getValidations,
    getRoutinePerformance: mocks.getRoutinePerformance,
    getRoutineComparison: mocks.getRoutineComparison,
    getIntensityPerformance: mocks.getIntensityPerformance,
    getExerciseAbandonment: mocks.getExerciseAbandonment,
    getAdjustmentPerformance: mocks.getAdjustmentPerformance,
  }),
}))

vi.mock('../../../infrastructure/repositories/programs/programRepositoryFactory', () => ({
  createProgramRepository: () => ({ getAll: mocks.getPrograms }),
}))

vi.mock('../../../infrastructure/repositories/routines/routineRepositoryFactory', () => ({
  createRoutineRepository: () => ({ getAll: mocks.getRoutines }),
}))

import AdminReportsSection from './AdminReportsSection'

const PROGRAMS = [
  { id: 1, name: 'Hipertrofia' },
  { id: 2, name: 'Resistencia' },
]

const ROUTINES = [
  { id: 1, name: 'Rutina A' },
  { id: 2, name: 'Rutina B' },
  { id: 3, name: 'Rutina C' },
]

const GENERATED = {
  program: PROGRAMS[0],
  total: 2,
  routines: [
    {
      routineId: 1,
      routineName: 'Rutina A',
      creatorId: 3,
      creatorName: 'Zoe Entrenadora',
      date: '2026-12-10T00:00:00.000Z',
      parameters: {
        strength: 4,
        cardio: 2,
        flexibility: 1,
        exercisesNumber: 8,
      },
    },
    {
      routineId: 2,
      routineName: 'Rutina B',
      creatorId: 4,
      creatorName: 'Ana Entrenadora',
      date: '2026-12-01T00:00:00.000Z',
      parameters: {
        strength: 2,
        cardio: 4,
        flexibility: 2,
        exercisesNumber: 6,
      },
    },
  ],
}

const TOP_EXERCISES = {
  program: PROGRAMS[0],
  totalFinalRoutines: 4,
  exercises: [
    {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      intensity: 'ALTA',
      muscleGroups: [{ id: 1, name: 'Pectorales' }],
      routinesCount: 4,
      usagePercentage: 100,
    },
  ],
  byIntensity: [],
  summary: {
    usageByIntensity: [{ intensity: 'ALTA', uses: 4, percentage: 100 }],
    usageByMuscleGroup: [{ name: 'Pectorales', uses: 4, percentage: 100 }],
  },
}

const VALIDATIONS = {
  validator: { id: 4, name: 'María González' },
  total: 1,
  validations: [
    {
      validationId: 1,
      routineId: 1,
      routineName: 'Rutina A',
      programs: [PROGRAMS[0]],
      state: 'Aprobada',
      validationDate: '2026-12-11T00:00:00.000Z',
      observations: 'Bien distribuida',
    },
  ],
  summary: { approved: 1, rejected: 0 },
}

const COMPARISON = {
  routines: [1, 2].map((id) => ({
    id,
    name: `Rutina ${id === 1 ? 'A' : 'B'}`,
    programs: [PROGRAMS[0]],
    exerciseCount: 6,
    intensityDistribution: [{ intensity: 'Medio', exercises: 6, percentage: 100 }],
    muscleGroupDistribution: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 6, percentage: 100 },
    ],
    criteria: [{ code: 'EXERCISE_COUNT', name: 'Cantidad coherente', status: 'MET' }],
    balance: { criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
  })),
  comparison: { balanceRanking: [] },
}

describe('AdminReportsSection', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()

    mocks.getPrograms.mockResolvedValue(PROGRAMS)
    mocks.getRoutines.mockResolvedValue(ROUTINES)
    mocks.getValidators.mockResolvedValue([
      { id: 4, name: 'María González' },
      { id: 5, name: 'Satoru Gojo' },
    ])
    mocks.getGeneratedRoutines.mockResolvedValue(GENERATED)
    mocks.getTopExercises.mockResolvedValue(TOP_EXERCISES)
    mocks.getValidations.mockResolvedValue(VALIDATIONS)
    mocks.getRoutinePerformance.mockResolvedValue({
      summary: {
        totalRoutines: 1,
        totalSessions: 3,
        totalClients: 2,
        averageCompletionRate: 80,
        byIntensity: [
          {
            intensity: 'BAJA',
            plannedExecutions: 4,
            completedExecutions: 4,
            completionRate: 100,
          },
        ],
      },
      routines: [
        {
          routineId: 1,
          routineName: 'Rutina A',
          programs: [PROGRAMS[0]],
          sessions: 3,
          clientCount: 2,
          averageCompletionRate: 80,
        },
      ],
      comparison: [],
    })
    mocks.getRoutineComparison.mockResolvedValue(COMPARISON)
    mocks.getIntensityPerformance.mockResolvedValue({
      programs: [],
      comparison: [],
    })
    mocks.getExerciseAbandonment.mockResolvedValue({
      period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
      summary: { exercisesAnalyzed: 0, abandonmentRate: 0 },
      exercises: [],
    })
    mocks.getAdjustmentPerformance.mockResolvedValue({
      rows: [],
      summary: { total: 0, above: 0, equal: 0, below: 0, noData: 0 },
    })
  })

  afterEach(cleanup)

  it('muestra el reporte de rutinas generadas del primer programa', async () => {
    render(<AdminReportsSection />)

    expect(await screen.findByText('Rutina A')).toBeInTheDocument()
    expect(screen.getByText('Zoe Entrenadora')).toBeInTheDocument()
    expect(mocks.getGeneratedRoutines).toHaveBeenCalledWith(1, {
      dateFrom: undefined,
      dateTo: undefined,
    })
    expect(
      screen.getByRole('button', { name: 'Exportar a PDF' }),
    ).toBeInTheDocument()
  })

  it('recarga el reporte al cambiar de programa y al fijar fechas', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Rutina A')

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia' }))
    await waitFor(() =>
      expect(mocks.getGeneratedRoutines).toHaveBeenCalledWith(2, {
        dateFrom: undefined,
        dateTo: undefined,
      }),
    )

    fireEvent.change(screen.getByLabelText('Fecha inicial del reporte'), {
      target: { value: '2026-12-01' },
    })
    await waitFor(() =>
      expect(mocks.getGeneratedRoutines).toHaveBeenCalledWith(2, {
        dateFrom: '2026-12-01',
        dateTo: undefined,
      }),
    )
  })

  it('ordena las filas por la columna elegida', async () => {
    render(<AdminReportsSection />)
    const table = await screen.findByRole('table')

    fireEvent.click(
      within(table).getByRole('button', { name: 'Ordenar por Creador' }),
    )

    const names = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[1].textContent)
    expect(names).toEqual(['Ana Entrenadora', 'Zoe Entrenadora'])
  })

  it('muestra el reporte de ejercicios populares al cambiar de pestaña', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Rutina A')

    fireEvent.click(screen.getByRole('tab', { name: 'Ejercicios populares' }))

    expect(await screen.findByText('Press de banca')).toBeInTheDocument()
    expect(screen.getByText('Usos por intensidad')).toBeInTheDocument()
    expect(mocks.getTopExercises).toHaveBeenCalledWith(1)
  })

  it('consulta las validaciones del revisor seleccionado', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Rutina A')

    fireEvent.click(screen.getByRole('tab', { name: 'Validaciones' }))
    await screen.findByText('Bien distribuida')

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por revisor' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Satoru Gojo' }))

    await waitFor(() =>
      expect(mocks.getValidations).toHaveBeenCalledWith(5, {
        dateFrom: undefined,
        dateTo: undefined,
      }),
    )
  })

  it('permite elegir rutinas en la comparación', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Rutina A')

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    expect(
      await screen.findByText('Rutinas a comparar (entre 2 y 5)'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(mocks.getRoutineComparison).toHaveBeenCalledWith([1, 2]),
    )
    expect((await screen.findAllByText('Cantidad coherente')).length).toBe(2)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Rutina C' }))

    await waitFor(() =>
      expect(mocks.getRoutineComparison).toHaveBeenCalledWith([1, 2, 3]),
    )
  })

  it('muestra el error del backend sin ocultar los filtros', async () => {
    mocks.getGeneratedRoutines.mockRejectedValue(
      new Error('El programa no existe.'),
    )
    render(<AdminReportsSection />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El programa no existe.',
    )
    expect(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    ).toBeInTheDocument()
  })
})
