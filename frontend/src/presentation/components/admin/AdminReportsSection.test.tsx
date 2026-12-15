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
  program: {
    programId: 1,
    name: 'Hipertrofia',
    description: 'Programa de fuerza',
    objective: 'Hipertrofia',
    active: true,
    routineCount: 4,
    enrolledClientsCount: 10,
    attends: false,
  },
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
  byMuscleGroup: [],
  summary: {
    totalFinalRoutines: 4,
    distinctExercises: 1,
    totalUses: 4,
    usageByIntensity: [{ intensity: 'ALTA', exercises: 1, uses: 4, percentage: 100 }],
    usageByMuscleGroup: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 1, uses: 4, percentage: 100 },
    ],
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
  summary: {
    total: 1,
    approved: 1,
    rejected: 0,
    byMonth: [{ month: '2026-12', approved: 1, rejected: 0 }],
  },
}

const COMPARISON = {
  routines: [1, 2].map((id) => ({
    id,
    name: `Rutina ${id === 1 ? 'A' : 'B'}`,
    programs: [PROGRAMS[0]],
    validationStatus: 'Aprobada',
    declaredParameters: {
      exercisesNumber: 6,
      strength: 0.6,
      cardio: 0.2,
      flexibility: 0.2,
    },
    exerciseCount: 6,
    intensityDistribution: [{ intensity: 'Medio', exercises: 6, percentage: 100 }],
    muscleGroupDistribution: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 6, percentage: 100 },
    ],
    criteria: [
      {
        code: 'EXERCISE_COUNT',
        name: 'Cantidad coherente',
        status: 'MET',
        message: 'Contiene 6 ejercicios.',
      },
    ],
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
            level: 1,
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
          exerciseCount: 4,
          plannedExercises: 12,
          completedExercises: 10,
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
      generatedAt: '2026-12-13T10:00:00.000Z',
      period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
      summary: {
        exercisesAnalyzed: 0,
        assignments: 0,
        abandonedAssignments: 0,
        abandonmentRate: 0,
      },
      exercises: [],
    })
    mocks.getAdjustmentPerformance.mockResolvedValue({
      rows: [],
      byLocationProgram: [],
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

  it('maneja valores nulos en desempeño de rutinas, intensidad y ajustes', async () => {
    mocks.getRoutinePerformance.mockResolvedValue({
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
          routineId: 1,
          routineName: 'Rutina sin sesiones',
          programs: [PROGRAMS[0]],
          sessions: 0,
          clientCount: 0,
          exerciseCount: 3,
          plannedExercises: 0,
          completedExercises: 0,
          averageCompletionRate: null,
        },
      ],
      comparison: [],
    })

    mocks.getIntensityPerformance.mockResolvedValue({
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
            explanation: 'Sin datos suficientes.',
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
      comparison: [],
    })

    mocks.getAdjustmentPerformance.mockResolvedValue({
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
        {
          clientId: 9,
          clientName: 'Light Yagami',
          locationId: 1,
          locationName: 'Sede Centro',
          programId: 2,
          programName: 'Resistencia',
          adjustmentRequests: 1,
          clientSessions: 2,
          clientAverage: 80,
          locationSessions: 4,
          locationAverage: 75,
          difference: 5,
          status: 'POR_ENCIMA',
        },
      ],
      byLocationProgram: [],
      summary: { total: 2, above: 1, equal: 0, below: 0, noData: 1 },
    })

    render(<AdminReportsSection />)
    await screen.findByText('Rutina A')

    fireEvent.click(screen.getByRole('tab', { name: 'Desempeño en rutinas' }))
    expect(await screen.findByText('Rutina sin sesiones')).toBeInTheDocument()
    expect(screen.getByText('0 % · Sin ejecuciones')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Intensidad y desempeño' }))
    expect(await screen.findByText('Correlación por programa')).toBeInTheDocument()
    expect(
      screen.getByText('Rendimiento por intensidad · Hipertrofia'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Ajustes' }))
    expect(await screen.findByText('SIN_DATOS')).toBeInTheDocument()
    expect(screen.getByText('+5 pp')).toBeInTheDocument()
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