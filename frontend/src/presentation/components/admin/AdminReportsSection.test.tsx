import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GeneratedRoutinesReportPage } from '../../../domain/entities/GeneratedRoutinesReport'
import type { PopularExercisesReport as PopularExercisesReportData } from '../../../domain/entities/PopularExercisesReport'
import type { ValidatedRoutinesReportPage } from '../../../domain/entities/ValidatedRoutinesReport'

const mocks = vi.hoisted(() => ({
  getValidators: vi.fn(),
  getClients: vi.fn(),
  getProgressReport: vi.fn(),
  getGeneratedRoutines: vi.fn(),
  getTopExercises: vi.fn(),
  getValidations: vi.fn(),
  getRoutinePerformance: vi.fn(),
  getRoutineComparison: vi.fn(),
  getIntensityPerformance: vi.fn(),
  getExerciseAbandonment: vi.fn(),
  getAdjustmentPerformance: vi.fn(),
  downloadReportPdf: vi.fn(),
  getPrograms: vi.fn(),
  getRoutines: vi.fn(),
  getGeneratedRoutinesReport: vi.fn(),
  getPopularExercisesReport: vi.fn(),
  getValidatedRoutinesReport: vi.fn(),
  getProgramRoutines: vi.fn(),
  compareRoutines: vi.fn(),
  exportComparisonPdf: vi.fn(),
}))

vi.mock('../../../infrastructure/repositories/admin/adminReportRepositoryFactory', () => ({
  createAdminReportRepository: () => ({
    getValidators: mocks.getValidators,
    getClients: mocks.getClients,
    getProgressReport: mocks.getProgressReport,
    getGeneratedRoutines: mocks.getGeneratedRoutines,
    getTopExercises: mocks.getTopExercises,
    getValidations: mocks.getValidations,
    getRoutinePerformance: mocks.getRoutinePerformance,
    getRoutineComparison: mocks.getRoutineComparison,
    getIntensityPerformance: mocks.getIntensityPerformance,
    getExerciseAbandonment: mocks.getExerciseAbandonment,
    getAdjustmentPerformance: mocks.getAdjustmentPerformance,
    downloadReportPdf: mocks.downloadReportPdf,
  }),
}))

vi.mock('../../../infrastructure/repositories/programs/programRepositoryFactory', () => ({
  createProgramRepository: () => ({ getAll: mocks.getPrograms }),
}))

vi.mock('../../../infrastructure/repositories/routines/routineRepositoryFactory', () => ({
  createRoutineRepository: () => ({ getAll: mocks.getRoutines }),
}))

vi.mock(
  '../../../infrastructure/repositories/reports/generatedRoutinesReportRepositoryFactory',
  () => ({
    createGeneratedRoutinesReportRepository: () => ({
      getReport: mocks.getGeneratedRoutinesReport,
      exportPdf: vi.fn(),
    }),
  }),
)

vi.mock(
  '../../../infrastructure/repositories/reports/popularExercisesReportRepositoryFactory',
  () => ({
    createPopularExercisesReportRepository: () => ({
      getReport: mocks.getPopularExercisesReport,
      exportPdf: vi.fn(),
    }),
  }),
)

vi.mock(
  '../../../infrastructure/repositories/reports/validatedRoutinesReportRepositoryFactory',
  () => ({
    createValidatedRoutinesReportRepository: () => ({
      getReport: mocks.getValidatedRoutinesReport,
      exportPdf: vi.fn(),
    }),
  }),
)

vi.mock(
  '../../../infrastructure/repositories/reports/routineComparisonRepositoryFactory',
  () => ({
    createRoutineComparisonRepository: () => ({
      getProgramRoutines: mocks.getProgramRoutines,
      compare: mocks.compareRoutines,
      exportPdf: mocks.exportComparisonPdf,
    }),
  }),
)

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

const PROGRESS = {
  client: null,
  summary: {
    sessions: 5,
    totalMinutes: 300,
    averageDurationMinutes: 60,
    averageCompletionRate: 90,
    completedExercises: 20,
    executedExercises: 22,
    totalRoutineExercises: 22,
    firstSessionDate: '2026-10-01T00:00:00.000Z',
    lastSessionDate: '2026-12-10T00:00:00.000Z',
  },
  byProgram: [
    {
      programId: 1,
      programName: 'Hipertrofia',
      sessions: 5,
      totalMinutes: 300,
      averageDurationMinutes: 60,
      averageCompletionRate: 90,
      completedExercises: 20,
      executedExercises: 22,
      totalRoutineExercises: 22,
      firstSessionDate: '2026-10-01T00:00:00.000Z',
      lastSessionDate: '2026-12-10T00:00:00.000Z',
    },
  ],
  byMonth: [{ month: '2026-12', sessions: 5, totalMinutes: 300 }],
  byRoutine: [
    {
      routineId: 1,
      routineName: 'Rutina A',
      sessions: 5,
      totalMinutes: 300,
      averageCompletionRate: 90,
    },
  ],
  byClient: [
    {
      clientId: 9,
      clientName: 'Ana Pérez',
      sessions: 5,
      totalMinutes: 300,
      averageDurationMinutes: 60,
      averageCompletionRate: 90,
      completedExercises: 20,
      executedExercises: 22,
      totalRoutineExercises: 22,
    },
  ],
  recentSessions: [
    {
      id: 10,
      clientId: 9,
      clientName: 'Ana Pérez',
      routineId: 1,
      routineName: 'Rutina A',
      date: '2026-12-10T00:00:00.000Z',
      durationMinutes: 60,
      completionRate: 100,
      executedExercises: 5,
      completedExercises: 5,
      totalRoutineExercises: 5,
    },
  ],
}

const GENERATED_REPORT: GeneratedRoutinesReportPage = {
  program: { id: 1, name: 'Hipertrofia' },
  routines: [
    {
      routineId: 1,
      routineName: 'Rutina A',
      creatorId: 3,
      creatorName: 'Zoe Entrenadora',
      date: '2026-12-10T00:00:00.000Z',
      parameters: {
        strength: 0.8,
        cardio: 0.2,
        flexibility: 0,
        exercisesNumber: 8,
      },
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 1,
    creatorsSummary: { 3: 1 },
    byMonth: [{ month: '2026-12', creatorsSummary: { 3: 1 } }],
  },
}

const POPULAR_REPORT: PopularExercisesReportData = {
  program: { id: 1, name: 'Hipertrofia' },
  totalFinalRoutines: 2,
  exercises: [
    {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      intensity: 'Alto',
      muscleGroups: [{ id: 1, name: 'Pectorales' }],
      routinesCount: 2,
      usagePercentage: 100,
    },
  ],
  summary: {
    totalFinalRoutines: 2,
    distinctExercises: 1,
    totalUses: 2,
    usageByIntensity: [
      { intensity: 'Alto', exercises: 1, uses: 2, percentage: 100 },
    ],
    usageByMuscleGroup: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 1, uses: 2, percentage: 100 },
    ],
  },
}

const COMPARISON = {
  routines: ROUTINES.slice(0, 2).map((routine) => ({
    id: routine.id,
    name: routine.name,
    programs: [{ id: 1, name: 'Hipertrofia' }],
    validationStatus: 'Aprobada',
    declaredParameters: {
      exercisesNumber: 5,
      strength: 0.8,
      cardio: 0.2,
      flexibility: 0,
    },
    exerciseCount: 5,
    muscleGroupDistribution: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 3, percentage: 60 },
    ],
    intensityDistribution: [
      { intensity: 'Alto' as const, exercises: 3, percentage: 60 },
    ],
    typeProportions: [
      { type: 'FUERZA' as const, declaredPercentage: 80, exercisesOfType: 5 },
    ],
    criteria: [
      {
        code: 'MUSCLE_BALANCE' as const,
        name: 'Reparto sin grupo dominante',
        status: 'MET' as const,
        message: 'Ningún grupo concentra más de la mitad.',
      },
    ],
    balance: { criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
  })),
  comparison: {
    muscleGroups: [
      {
        muscleGroupId: 1,
        name: 'Pectorales',
        percentages: [
          { routineId: 1, percentage: 60 },
          { routineId: 2, percentage: 60 },
        ],
      },
    ],
    intensities: [
      {
        intensity: 'Alto' as const,
        percentages: [
          { routineId: 1, percentage: 60 },
          { routineId: 2, percentage: 60 },
        ],
      },
    ],
    criteria: [
      {
        code: 'MUSCLE_BALANCE' as const,
        name: 'Reparto sin grupo dominante',
        results: [
          { routineId: 1, status: 'MET' as const },
          { routineId: 2, status: 'MET' as const },
        ],
      },
    ],
    balanceRanking: [
      { routineId: 1, criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
      { routineId: 2, criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
    ],
  },
}

const ANALYSIS_INTENSITY = {
  programs: [
    {
      programId: 1,
      programName: 'Hipertrofia',
      sessions: 2,
      clients: 1,
      correlation: {
        coefficient: 0.5,
        strength: 'MODERADA',
        direction: 'POSITIVA',
        dataPoints: 2,
        explanation: 'Explicación de prueba.',
      },
      byIntensity: [
        {
          intensity: 'MEDIA',
          level: 2,
          clients: 1,
          plannedExercises: 2,
          completedExercises: 1,
          averagePerformance: 50,
        },
      ],
      points: [],
    },
  ],
  comparison: [],
}

const ANALYSIS_ABANDONMENT = {
  generatedAt: '2026-12-13T10:00:00.000Z',
  period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
  summary: {
    exercisesAnalyzed: 1,
    assignments: 1,
    abandonedAssignments: 1,
    abandonmentRate: 100,
  },
  exercises: [
    {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      creator: { id: 3, name: 'Carlos Pérez' },
      programs: [{ id: 1, name: 'Hipertrofia' }],
      assignedClients: 1,
      abandonedClients: 1,
      abandonmentRate: 100,
    },
  ],
}

const ANALYSIS_ADJUSTMENTS = {
  rows: [],
  byLocationProgram: [],
  summary: { total: 0, above: 0, equal: 0, below: 0, noData: 0 },
}

const VALIDATED_REPORT: ValidatedRoutinesReportPage = {
  validator: { id: 4, name: 'María González' },
  validations: [
    {
      validationId: 12,
      routineId: 3,
      routineName: 'Movilidad general',
      programs: [{ id: 1, name: 'Hipertrofia' }],
      state: 'Aprobada',
      validationDate: '2026-12-10T00:00:00.000Z',
      observations: 'Cumple con los requisitos del programa',
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 1,
    approved: 1,
    rejected: 0,
    byMonth: [{ month: '2026-12', approved: 1, rejected: 0 }],
  },
}

function columnTexts(table: HTMLElement, columnIndex: number) {
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[columnIndex]?.textContent)
}

describe('AdminReportsSection', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()

    mocks.getPrograms.mockResolvedValue(PROGRAMS)
    mocks.getRoutines.mockResolvedValue(ROUTINES)
    mocks.getClients.mockResolvedValue([
      { id: 9, name: 'Ana Pérez' },
      { id: 15, name: 'Sofía Herrera' },
    ])
    mocks.getValidators.mockResolvedValue([
      { id: 4, name: 'María González' },
      { id: 5, name: 'Satoru Gojo' },
    ])
    mocks.getProgressReport.mockResolvedValue(PROGRESS)
    mocks.getGeneratedRoutinesReport.mockResolvedValue(GENERATED_REPORT)
    mocks.getPopularExercisesReport.mockResolvedValue(POPULAR_REPORT)
    mocks.getValidatedRoutinesReport.mockResolvedValue(VALIDATED_REPORT)
    mocks.getProgramRoutines.mockResolvedValue(ROUTINES.slice(0, 2))
    mocks.compareRoutines.mockResolvedValue(COMPARISON)
    mocks.getIntensityPerformance.mockResolvedValue(ANALYSIS_INTENSITY)
    mocks.getExerciseAbandonment.mockResolvedValue(ANALYSIS_ABANDONMENT)
    mocks.getAdjustmentPerformance.mockResolvedValue(ANALYSIS_ADJUSTMENTS)
    mocks.downloadReportPdf.mockResolvedValue(undefined)
  })

  afterEach(cleanup)

  it('muestra el reporte general de progreso por defecto y permite descargar el PDF', async () => {
    render(<AdminReportsSection />)

    expect(await screen.findByText('Progreso por cliente')).toBeInTheDocument()
    expect(screen.getAllByText('Ana Pérez').length).toBeGreaterThan(0)
    expect(screen.getByText('300 min')).toBeInTheDocument()
    expect(mocks.getProgressReport).toHaveBeenCalledWith({
      clientId: undefined,
      programId: undefined,
      routineId: undefined,
      dateFrom: undefined,
      dateTo: undefined,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() =>
      expect(mocks.downloadReportPdf).toHaveBeenCalledWith(
        {
          tab: 'progress',
          filters: {
            clientId: undefined,
            programId: undefined,
            routineId: undefined,
            dateFrom: undefined,
            dateTo: undefined,
          },
        },
        'MatCom-Reportes-Progreso general',
      ),
    )
  })

  it('filtra el progreso general por cliente y programa', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por cliente' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Ana Pérez' }))

    await waitFor(() =>
      expect(mocks.getProgressReport).toHaveBeenCalledWith({
        clientId: 9,
        programId: undefined,
        routineId: undefined,
        dateFrom: undefined,
        dateTo: undefined,
      }),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Hipertrofia' }))

    await waitFor(() =>
      expect(mocks.getProgressReport).toHaveBeenCalledWith({
        clientId: 9,
        programId: 1,
        routineId: undefined,
        dateFrom: undefined,
        dateTo: undefined,
      }),
    )
  })

  it('muestra Rutinas generadas con el componente reutilizable sin Reportes globales', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    const panel = screen.getByRole('tabpanel', { name: 'Rutinas generadas' })
    expect(
      within(panel).queryByRole('heading', { name: 'Reportes globales' }),
    ).not.toBeInTheDocument()
    expect(
      await within(panel).findByRole('table', {
        name: 'Rutinas generadas automáticamente',
      }),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Zoe Entrenadora')).toBeInTheDocument()
    expect(mocks.getGeneratedRoutinesReport).toHaveBeenCalledWith({
      programId: 1,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    })
    expect(mocks.getGeneratedRoutines).not.toHaveBeenCalled()
  })

  it('muestra Ejercicios populares con el componente reutilizable sin Reportes globales', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Ejercicios populares' }))

    const panel = screen.getByRole('tabpanel', { name: 'Ejercicios populares' })
    expect(
      within(panel).queryByRole('heading', { name: 'Reportes globales' }),
    ).not.toBeInTheDocument()
    expect(
      await within(panel).findByRole('table', {
        name: 'Ejercicios más usados en rutinas aprobadas del programa',
      }),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Press de banca')).toBeInTheDocument()
    expect(mocks.getPopularExercisesReport).toHaveBeenCalledWith({
      programId: 1,
      limit: 10,
      sortBy: 'routinesCount',
      sortOrder: 'desc',
    })
  })

  it('muestra Validaciones con el selector de revisores sin Reportes globales', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Validaciones' }))

    const panel = screen.getByRole('tabpanel', { name: 'Validaciones' })
    expect(
      within(panel).queryByRole('heading', { name: 'Reportes globales' }),
    ).not.toBeInTheDocument()
    expect(await within(panel).findByText('Movilidad general')).toBeInTheDocument()
    expect(
      within(panel).getByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    ).toBeInTheDocument()
    expect(mocks.getValidatedRoutinesReport).toHaveBeenCalledWith({
      validatorId: 4,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    })
  })

  it('ordena las filas por la columna elegida', async () => {
    render(<AdminReportsSection />)
    const tables = await screen.findAllByRole('table')
    const clientTable = tables[0]

    fireEvent.click(
      within(clientTable).getByRole('button', { name: 'Ordenar por Minutos' }),
    )

    expect(within(clientTable).getByText('300')).toBeInTheDocument()
  })

  it('ordena Actividad reciente por fecha cronológica', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      recentSessions: [
        {
          ...PROGRESS.recentSessions[0],
          id: 1,
          clientName: 'Enero',
          date: '2026-01-05T00:00:00.000Z',
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 2,
          clientName: 'Diciembre',
          date: '2026-12-10T00:00:00.000Z',
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 3,
          clientName: 'Marzo',
          date: '2026-03-02T00:00:00.000Z',
        },
      ],
    })
    render(<AdminReportsSection />)
    const recentTable = (await screen.findAllByRole('table'))[2]

    fireEvent.click(
      within(recentTable).getByRole('button', { name: 'Ordenar por Fecha' }),
    )

    expect(columnTexts(recentTable, 1)).toEqual([
      'Diciembre',
      'Marzo',
      'Enero',
    ])
  })

  it('ordena Actividad reciente por finalización numérica', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      recentSessions: [
        {
          ...PROGRESS.recentSessions[0],
          id: 1,
          clientName: 'Cien',
          completionRate: 100,
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 2,
          clientName: 'Cincuenta',
          completionRate: 50,
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 3,
          clientName: 'Noventa y cinco',
          completionRate: 95,
        },
      ],
    })
    render(<AdminReportsSection />)
    const recentTable = (await screen.findAllByRole('table'))[2]

    fireEvent.click(
      within(recentTable).getByRole('button', {
        name: 'Ordenar por Finalización',
      }),
    )

    expect(columnTexts(recentTable, 1)).toEqual([
      'Cincuenta',
      'Noventa y cinco',
      'Cien',
    ])
  })

  it('ordena Actividad reciente por duración numérica', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      recentSessions: [
        {
          ...PROGRESS.recentSessions[0],
          id: 1,
          clientName: 'Larga',
          durationMinutes: 120,
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 2,
          clientName: 'Corta',
          durationMinutes: 50,
        },
        {
          ...PROGRESS.recentSessions[0],
          id: 3,
          clientName: 'Media',
          durationMinutes: 70,
        },
      ],
    })
    render(<AdminReportsSection />)
    const recentTable = (await screen.findAllByRole('table'))[2]

    fireEvent.click(
      within(recentTable).getByRole('button', {
        name: 'Ordenar por Duración',
      }),
    )

    expect(columnTexts(recentTable, 1)).toEqual(['Corta', 'Media', 'Larga'])
  })

  it('ordena Progreso por cliente por proporción de ejercicios', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      byClient: [
        {
          ...PROGRESS.byClient[0],
          clientId: 1,
          clientName: 'Mitad',
          completedExercises: 5,
          totalRoutineExercises: 10,
          executedExercises: 10,
        },
        {
          ...PROGRESS.byClient[0],
          clientId: 2,
          clientName: 'Casi todo',
          completedExercises: 9,
          totalRoutineExercises: 10,
          executedExercises: 10,
        },
        {
          ...PROGRESS.byClient[0],
          clientId: 3,
          clientName: 'Menos de la mitad',
          completedExercises: 8,
          totalRoutineExercises: 20,
          executedExercises: 20,
        },
      ],
    })
    render(<AdminReportsSection />)
    const clientTable = (await screen.findAllByRole('table'))[0]

    fireEvent.click(
      within(clientTable).getByRole('button', {
        name: 'Ordenar por Ejercicios',
      }),
    )

    expect(columnTexts(clientTable, 0)).toEqual([
      'Menos de la mitad',
      'Mitad',
      'Casi todo',
    ])
  })

  it('ordena Progreso por cliente por duración media y cumplimiento numéricos', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      byClient: [
        {
          ...PROGRESS.byClient[0],
          clientId: 1,
          clientName: 'Larga',
          averageDurationMinutes: 120,
          averageCompletionRate: 100,
        },
        {
          ...PROGRESS.byClient[0],
          clientId: 2,
          clientName: 'Corta',
          averageDurationMinutes: 50,
          averageCompletionRate: 50,
        },
        {
          ...PROGRESS.byClient[0],
          clientId: 3,
          clientName: 'Media',
          averageDurationMinutes: 70,
          averageCompletionRate: 95,
        },
      ],
    })
    render(<AdminReportsSection />)
    const clientTable = (await screen.findAllByRole('table'))[0]

    fireEvent.click(
      within(clientTable).getByRole('button', {
        name: 'Ordenar por Duración media',
      }),
    )
    expect(columnTexts(clientTable, 0)).toEqual(['Corta', 'Media', 'Larga'])

    fireEvent.click(
      within(clientTable).getByRole('button', {
        name: 'Ordenar por Cumplimiento',
      }),
    )
    expect(columnTexts(clientTable, 0)).toEqual(['Corta', 'Media', 'Larga'])
  })

  it('ordena Progreso por rutina por cumplimiento numérico', async () => {
    mocks.getProgressReport.mockResolvedValue({
      ...PROGRESS,
      byRoutine: [
        {
          ...PROGRESS.byRoutine[0],
          routineId: 1,
          routineName: 'Rutina cien',
          averageCompletionRate: 100,
        },
        {
          ...PROGRESS.byRoutine[0],
          routineId: 2,
          routineName: 'Rutina cincuenta',
          averageCompletionRate: 50,
        },
        {
          ...PROGRESS.byRoutine[0],
          routineId: 3,
          routineName: 'Rutina noventa',
          averageCompletionRate: 90,
        },
      ],
    })
    render(<AdminReportsSection />)
    const routineTable = (await screen.findAllByRole('table'))[1]

    fireEvent.click(
      within(routineTable).getByRole('button', {
        name: 'Ordenar por Cumplimiento',
      }),
    )

    expect(columnTexts(routineTable, 0)).toEqual([
      'Rutina cincuenta',
      'Rutina noventa',
      'Rutina cien',
    ])
  })

  it('ordena Desempeño en rutinas por finalización numérica', async () => {
    mocks.getRoutinePerformance.mockResolvedValue({
      summary: {
        totalRoutines: 3,
        totalSessions: 6,
        totalClients: 2,
        averageCompletionRate: 80,
        byIntensity: [],
      },
      routines: [
        {
          routineId: 1,
          routineName: 'Rutina cien',
          programs: [],
          sessions: 2,
          clientCount: 1,
          exerciseCount: 5,
          plannedExercises: 10,
          completedExercises: 10,
          averageCompletionRate: 100,
        },
        {
          routineId: 2,
          routineName: 'Rutina cincuenta',
          programs: [],
          sessions: 2,
          clientCount: 1,
          exerciseCount: 5,
          plannedExercises: 10,
          completedExercises: 5,
          averageCompletionRate: 50,
        },
        {
          routineId: 3,
          routineName: 'Rutina noventa',
          programs: [],
          sessions: 2,
          clientCount: 1,
          exerciseCount: 5,
          plannedExercises: 10,
          completedExercises: 9,
          averageCompletionRate: 90,
        },
      ],
      comparison: [],
    })
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Desempeño en rutinas' }))
    const table = await screen.findByRole('table')

    fireEvent.click(
      within(table).getByRole('button', {
        name: 'Ordenar por Finalización',
      }),
    )

    expect(columnTexts(table, 0)).toEqual([
      'Rutina cincuenta',
      'Rutina noventa',
      'Rutina cien',
    ])
  })

  it('muestra el error del backend sin ocultar los filtros', async () => {
    mocks.getProgressReport.mockRejectedValue(
      new Error('No se pudo cargar el progreso.'),
    )
    render(<AdminReportsSection />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el progreso.',
    )
    expect(
      screen.getByRole('button', { name: 'Filtrar reporte por cliente' }),
    ).toBeInTheDocument()
  })

  it('no consulta rutinas generadas si no hay programas', async () => {
    mocks.getPrograms.mockResolvedValue([])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    expect(
      await screen.findByText(
        'No hay programas disponibles para consultar este reporte.',
      ),
    ).toBeInTheDocument()
    expect(mocks.getGeneratedRoutinesReport).not.toHaveBeenCalled()
  })

  it('muestra Comparación de rutinas con el componente reutilizable y todos los programas', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Comparación de rutinas',
    })
    expect(
      within(panel).queryByRole('heading', { name: 'Reportes globales' }),
    ).not.toBeInTheDocument()
    expect(
      await within(panel).findByRole('heading', {
        name: 'Distribución por grupo muscular',
      }),
    ).toBeInTheDocument()
    expect(mocks.getProgramRoutines).toHaveBeenCalledWith(1)
    expect(mocks.compareRoutines).toHaveBeenCalledWith([1, 2])
    expect(mocks.getRoutineComparison).not.toHaveBeenCalled()

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa de la comparación de rutinas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia' }),
    ).toBeInTheDocument()
  })

  it('avisa en la comparación si el programa tiene menos de dos rutinas', async () => {
    mocks.getProgramRoutines.mockResolvedValue([{ id: 1, name: 'Rutina A' }])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    expect(
      await screen.findByText(
        'El programa necesita al menos dos rutinas para comparar.',
      ),
    ).toBeInTheDocument()
    expect(mocks.compareRoutines).not.toHaveBeenCalled()
    expect(mocks.getRoutineComparison).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Exportar a PDF' }),
    ).toBeDisabled()
  })

  it('unifica intensidad, abandono y ajustes en Análisis de programas', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    expect(
      screen.queryByRole('tab', { name: 'Intensidad y desempeño' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('tab', { name: 'Abandono' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('tab', { name: 'Ajustes' }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Análisis de programas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Análisis de programas',
    })
    expect(
      await within(panel).findByRole('heading', {
        name: 'Intensidad y desempeño',
      }),
    ).toBeInTheDocument()
    expect(mocks.getIntensityPerformance).toHaveBeenCalledWith({ programId: 1 })
    expect(mocks.getExerciseAbandonment).toHaveBeenCalledWith({ programId: 1 })
    expect(mocks.getAdjustmentPerformance).toHaveBeenCalledWith({ programId: 1 })
    expect(
      within(panel).queryByRole('heading', { name: 'Reportes globales' }),
    ).not.toBeInTheDocument()

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del análisis de programas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia' }),
    ).toBeInTheDocument()
  })

  it('no consulta validaciones si no hay revisores', async () => {
    mocks.getValidators.mockResolvedValue([])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Validaciones' }))

    expect(
      await screen.findByText(
        'No hay jefes de sala disponibles para consultar este reporte.',
      ),
    ).toBeInTheDocument()
    expect(mocks.getValidatedRoutinesReport).not.toHaveBeenCalled()
  })
})
