import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserRole } from '../../../../application/dtos/auth'
import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { ClientProgressReport } from '../../../../domain/entities/ClientTraining'
import type { GeneratedRoutinesReportPage } from '../../../../domain/entities/GeneratedRoutinesReport'
import type { PopularExercisesReport as PopularExercisesReportData } from '../../../../domain/entities/PopularExercisesReport'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import type { ValidatedRoutinesReportPage } from '../../../../domain/entities/ValidatedRoutinesReport'

const {
  getProgressReport,
  getGeneratedRoutinesReport,
  exportGeneratedReport,
  getPopularExercisesReport,
  exportPopularReport,
  getValidatedRoutinesReport,
  exportValidatedReport,
  getProgramRoutines,
  compareRoutines,
  exportComparisonPdf,
  getIntensityPerformance,
  getExerciseAbandonment,
  getAdjustmentPerformance,
  downloadReportPdf,
} = vi.hoisted(() => ({
  getProgressReport: vi.fn(),
  getGeneratedRoutinesReport: vi.fn(),
  exportGeneratedReport: vi.fn(),
  getPopularExercisesReport: vi.fn(),
  exportPopularReport: vi.fn(),
  getValidatedRoutinesReport: vi.fn(),
  exportValidatedReport: vi.fn(),
  getProgramRoutines: vi.fn(),
  compareRoutines: vi.fn(),
  exportComparisonPdf: vi.fn(),
  getIntensityPerformance: vi.fn(),
  getExerciseAbandonment: vi.fn(),
  getAdjustmentPerformance: vi.fn(),
  downloadReportPdf: vi.fn(),
}))

vi.mock('../../../../infrastructure/repositories/clients/clientRepositoryFactory', () => ({
  createClientRepository: () => ({ getProgressReport }),
}))

vi.mock(
  '../../../../infrastructure/repositories/reports/generatedRoutinesReportRepositoryFactory',
  () => ({
    createGeneratedRoutinesReportRepository: () => ({
      getReport: getGeneratedRoutinesReport,
      exportPdf: exportGeneratedReport,
    }),
  }),
)

vi.mock(
  '../../../../infrastructure/repositories/reports/validatedRoutinesReportRepositoryFactory',
  () => ({
    createValidatedRoutinesReportRepository: () => ({
      getReport: getValidatedRoutinesReport,
      exportPdf: exportValidatedReport,
    }),
  }),
)

vi.mock(
  '../../../../infrastructure/repositories/reports/popularExercisesReportRepositoryFactory',
  () => ({
    createPopularExercisesReportRepository: () => ({
      getReport: getPopularExercisesReport,
      exportPdf: exportPopularReport,
    }),
  }),
)

vi.mock(
  '../../../../infrastructure/repositories/reports/routineComparisonRepositoryFactory',
  () => ({
    createRoutineComparisonRepository: () => ({
      getProgramRoutines,
      compare: compareRoutines,
      exportPdf: exportComparisonPdf,
    }),
  }),
)

vi.mock(
  '../../../../infrastructure/repositories/admin/adminReportRepositoryFactory',
  () => ({
    createAdminReportRepository: () => ({
      getIntensityPerformance,
      getExerciseAbandonment,
      getAdjustmentPerformance,
      downloadReportPdf,
    }),
  }),
)

import ReportsSection from './ReportsSection'

const PROGRAM: TrainingProgramSummary = {
  id: 1,
  name: 'Hipertrofia inicial',
  active: true,
  objective: '',
  description: '',
  enrolledClientsCount: 0,
  routineCount: 0,
  canGenerate: true,
  canValidate: true,
}

const OTHER_PROGRAM: TrainingProgramSummary = {
  ...PROGRAM,
  id: 2,
  name: 'Resistencia general',
  canGenerate: false,
}

const UNATTENDED_PROGRAM: TrainingProgramSummary = {
  ...PROGRAM,
  id: 4,
  name: 'Preparación deportiva',
  canGenerate: false,
  canValidate: false,
}

const ROUTINES: RoutineSummary[] = [
  {
    id: 1,
    name: 'Fuerza · Tren superior',
    date: '2026-12-09',
    idCreator: 3,
    creatorName: 'Carlos Pérez',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
  {
    id: 7,
    name: 'Empuje y tracción',
    date: '2026-12-06',
    idCreator: 3,
    creatorName: 'Carlos Pérez',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
  {
    id: 8,
    name: 'Circuito metabólico',
    date: '2026-12-05',
    idCreator: 4,
    creatorName: 'Ana Rodríguez',
    programNames: ['Resistencia general'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
  {
    id: 4,
    name: 'Rutina no atendida',
    date: '2026-12-04',
    idCreator: 5,
    creatorName: 'Otra Entrenadora',
    programNames: ['Preparación deportiva'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
  {
    id: 9,
    name: 'Movilidad de cadera',
    date: '2026-12-04',
    idCreator: 2,
    creatorName: 'María González',
    programNames: ['Movilidad y Bienestar'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
]

const ENROLLMENTS: ClientProgramEnrollment[] = [
  {
    clientId: 15,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20',
    state: 'Activo',
    routines: [
      { id: 1, idCreator: 3, assignmentState: 'Activo' },
      { id: 7, idCreator: 3, assignmentState: 'Completado' },
    ],
  },
  {
    clientId: 15,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-01',
    state: 'Activo',
    routines: [{ id: 8, idCreator: 4, assignmentState: 'Activo' }],
  },
  {
    clientId: 15,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 4,
    programName: 'Preparación deportiva',
    enrollmentDate: '2026-10-02',
    state: 'Activo',
    routines: [{ id: 4, idCreator: 5, assignmentState: 'Activo' }],
  },
  {
    clientId: 16,
    clientName: 'Luis Martín',
    locationName: 'Sede Norte',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-03',
    state: 'Activo',
    routines: [{ id: 8, idCreator: 4, assignmentState: 'Activo' }],
  },
  {
    clientId: 17,
    clientName: 'Carmen López',
    locationName: 'Sede Sur',
    programId: 4,
    programName: 'Preparación deportiva',
    enrollmentDate: '2026-10-04',
    state: 'Activo',
    routines: [{ id: 9, idCreator: 2, assignmentState: 'Activo' }],
  },
]

const REPORT: ClientProgressReport = {
  totalSessions: 1,
  averageCompletionRate: 67,
  totalMinutes: 45,
  byIntensity: [
    { intensity: 'Alto', totalExercises: 1, completedExercises: 1, completionRate: 100 },
    { intensity: 'Medio', totalExercises: 1, completedExercises: 0, completionRate: 0 },
    { intensity: 'Bajo', totalExercises: 1, completedExercises: 1, completionRate: 100 },
  ],
  history: [
    {
      sessionId: 4,
      executedAt: '2026-12-05',
      routineName: 'Empuje y tracción',
      programName: 'Hipertrofia inicial',
      durationMinutes: 45,
      completedCount: 2,
      totalCount: 3,
      completionRate: 67,
    },
  ],
}

const GENERATED_REPORT: GeneratedRoutinesReportPage = {
  program: { id: 1, name: 'Hipertrofia inicial' },
  routines: [
    {
      routineId: 1,
      routineName: 'Fuerza · Tren superior',
      creatorId: 3,
      creatorName: 'Carlos Pérez',
      date: '2026-12-09T00:00:00.000Z',
      parameters: {
        strength: 0.8,
        cardio: 0.2,
        flexibility: 0,
        exercisesNumber: 5,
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
  program: { id: 1, name: 'Hipertrofia inicial' },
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

const COMPARISON_ROUTINES = [
  { id: 1, name: 'Fuerza · Tren superior' },
  { id: 7, name: 'Empuje y tracción' },
]

const COMPARISON = {
  routines: COMPARISON_ROUTINES.map((routine) => ({
    id: routine.id,
    name: routine.name,
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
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
          { routineId: 7, percentage: 60 },
        ],
      },
    ],
    intensities: [
      {
        intensity: 'Alto' as const,
        percentages: [
          { routineId: 1, percentage: 60 },
          { routineId: 7, percentage: 60 },
        ],
      },
    ],
    criteria: [
      {
        code: 'MUSCLE_BALANCE' as const,
        name: 'Reparto sin grupo dominante',
        results: [
          { routineId: 1, status: 'MET' as const },
          { routineId: 7, status: 'MET' as const },
        ],
      },
    ],
    balanceRanking: [
      { routineId: 1, criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
      { routineId: 7, criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
    ],
  },
}

const ANALYSIS_INTENSITY = {
  programs: [
    {
      programId: 1,
      programName: 'Hipertrofia inicial',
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
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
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
  validator: { id: 6, name: 'Satoru Gojo' },
  validations: [
    {
      validationId: 12,
      routineId: 3,
      routineName: 'Movilidad general',
      programs: [{ id: 3, name: 'Movilidad y Bienestar' }],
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

function renderSection(
  initialFilters?: {
    clientId: number
    programId: number
    routineId: number
  },
  viewer: { id: number; name: string; role: UserRole } = {
    id: 6,
    name: 'Satoru Gojo',
    role: 'HEAD_TRAINER',
  },
) {
  render(
    <ReportsSection
      enrollments={ENROLLMENTS}
      programs={[PROGRAM, OTHER_PROGRAM, UNATTENDED_PROGRAM]}
      routines={ROUTINES}
      initialFilters={initialFilters}
      viewer={viewer}
    />,
  )
}

afterEach(cleanup)

beforeEach(() => {
  getProgressReport.mockReset()
  getProgressReport.mockResolvedValue(REPORT)
  getGeneratedRoutinesReport.mockReset()
  getGeneratedRoutinesReport.mockResolvedValue(GENERATED_REPORT)
  exportGeneratedReport.mockReset()
  getPopularExercisesReport.mockReset()
  getPopularExercisesReport.mockResolvedValue(POPULAR_REPORT)
  exportPopularReport.mockReset()
  getValidatedRoutinesReport.mockReset()
  getValidatedRoutinesReport.mockResolvedValue(VALIDATED_REPORT)
  exportValidatedReport.mockReset()
  getProgramRoutines.mockReset()
  getProgramRoutines.mockResolvedValue(COMPARISON_ROUTINES)
  compareRoutines.mockReset()
  compareRoutines.mockResolvedValue(COMPARISON)
  exportComparisonPdf.mockReset()
  getIntensityPerformance.mockReset()
  getIntensityPerformance.mockResolvedValue(ANALYSIS_INTENSITY)
  getExerciseAbandonment.mockReset()
  getExerciseAbandonment.mockResolvedValue(ANALYSIS_ABANDONMENT)
  getAdjustmentPerformance.mockReset()
  getAdjustmentPerformance.mockResolvedValue(ANALYSIS_ADJUSTMENTS)
  downloadReportPdf.mockReset()
})

describe('ReportsSection', () => {
  // El caso de uso reenvía también dateFrom/dateTo al repositorio; estas
  // pruebas no filtran por fecha, así que llegan como undefined.
  it('muestra Progreso de clientes por defecto y Análisis de programas con el componente reutilizable', async () => {
    renderSection()

    expect(
      screen.getByRole('tab', { name: 'Progreso de clientes' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('tabpanel', { name: 'Progreso de clientes' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('tab', { name: 'Análisis de rendimiento' }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Análisis de programas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Análisis de programas',
    })
    expect(panel).toBeVisible()
    expect(
      within(panel).getByText(
        'Solo puedes analizar los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    expect(
      await within(panel).findByRole('heading', {
        name: 'Intensidad y desempeño',
      }),
    ).toBeInTheDocument()
    expect(getIntensityPerformance).toHaveBeenCalledWith({ programId: 1 })
    expect(getExerciseAbandonment).toHaveBeenCalledWith({ programId: 1 })
    expect(getAdjustmentPerformance).toHaveBeenCalledWith({ programId: 1 })

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del análisis de programas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia general' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('solo ofrece en Análisis de programas los programas que el entrenador puede generar', async () => {
    renderSection(undefined, {
      id: 3,
      name: 'Carlos Pérez',
      role: 'TRAINER',
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Análisis de programas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Análisis de programas',
    })
    expect(
      within(panel).getByText(
        'Solo puedes analizar los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    await within(panel).findByRole('heading', {
      name: 'Intensidad y desempeño',
    })
    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del análisis de programas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Resistencia general' }),
    ).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('muestra Comparación de rutinas con el componente reutilizable para el jefe de sala', async () => {
    renderSection()

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Comparación de rutinas',
    })
    expect(panel).toBeVisible()
    expect(
      within(panel).getByText(
        'Solo puedes comparar rutinas de los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    expect(
      await within(panel).findByRole('heading', {
        name: 'Distribución por grupo muscular',
      }),
    ).toBeInTheDocument()
    expect(getProgramRoutines).toHaveBeenCalledWith(1)
    expect(compareRoutines).toHaveBeenCalledWith([1, 7])

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa de la comparación de rutinas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia general' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('solo ofrece en Comparación de rutinas los programas que el entrenador puede generar', async () => {
    renderSection(undefined, {
      id: 3,
      name: 'Carlos Pérez',
      role: 'TRAINER',
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    const panel = screen.getByRole('tabpanel', {
      name: 'Comparación de rutinas',
    })
    expect(
      within(panel).getByText(
        'Solo puedes comparar rutinas de los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    await within(panel).findByRole('heading', {
      name: 'Distribución por grupo muscular',
    })
    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa de la comparación de rutinas',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Resistencia general' }),
    ).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('muestra Ejercicios populares y ofrece los programas que atiende el jefe de sala', async () => {
    renderSection()

    fireEvent.click(screen.getByRole('tab', { name: 'Ejercicios populares' }))

    const panel = screen.getByRole('tabpanel', { name: 'Ejercicios populares' })
    expect(panel).toBeVisible()
    expect(
      within(panel).getByText(
        'Solo puedes ver los ejercicios populares de los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    expect(
      within(panel).getByText('Cargando reporte de ejercicios populares…'),
    ).toBeInTheDocument()

    expect(
      await within(panel).findByRole('table', {
        name: 'Ejercicios más usados en rutinas aprobadas del programa',
      }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(getPopularExercisesReport).toHaveBeenCalledWith({
        programId: 1,
        limit: 10,
        sortBy: 'routinesCount',
        sortOrder: 'desc',
      }),
    )

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del reporte de ejercicios populares',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia general' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('en Ejercicios populares ofrece al entrenador solo los programas que puede generar', async () => {
    renderSection(undefined, {
      id: 3,
      name: 'Carlos Pérez',
      role: 'TRAINER',
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Ejercicios populares' }))
    const panel = screen.getByRole('tabpanel', { name: 'Ejercicios populares' })
    expect(
      within(panel).getByText(
        'Solo puedes ver los ejercicios populares de los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    await within(panel).findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del reporte de ejercicios populares',
      }),
    )
    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Resistencia general' }),
    ).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('en Ejercicios populares ofrece al administrador todos los programas', async () => {
    renderSection(undefined, {
      id: 1,
      name: 'Administrador',
      role: 'ADMIN',
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Ejercicios populares' }))
    const panel = screen.getByRole('tabpanel', { name: 'Ejercicios populares' })
    await within(panel).findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })
    expect(
      within(panel).queryByText(/Solo puedes ver los ejercicios populares/),
    ).not.toBeInTheDocument()

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del reporte de ejercicios populares',
      }),
    )
    for (const name of [
      'Hipertrofia inicial',
      'Resistencia general',
      'Preparación deportiva',
    ]) {
      expect(
        within(panel).getByRole('option', { name }),
      ).toBeInTheDocument()
    }
  })

  it('oculta la pestaña Validación a un entrenador', () => {
    renderSection(undefined, {
      id: 3,
      name: 'Carlos Pérez',
      role: 'TRAINER',
    })

    expect(
      screen.queryByRole('tab', { name: 'Validación' }),
    ).not.toBeInTheDocument()
  })

  it('muestra las propias validaciones del jefe de sala sin selector', async () => {
    renderSection()

    fireEvent.click(screen.getByRole('tab', { name: 'Validación' }))

    const panel = screen.getByRole('tabpanel', { name: 'Validación' })
    expect(panel).toBeVisible()
    expect(
      within(panel).getByText('Estas son tus propias validaciones.'),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    ).not.toBeInTheDocument()
    expect(
      within(panel).getByText('Cargando reporte de validaciones…'),
    ).toBeInTheDocument()

    expect(
      await within(panel).findByText('Movilidad general'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(getValidatedRoutinesReport).toHaveBeenCalledWith({
        validatorId: 6,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('muestra Rutinas generadas y consulta el primer programa permitido', async () => {
    renderSection()

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    const panel = screen.getByRole('tabpanel', { name: 'Rutinas generadas' })
    expect(panel).toBeVisible()
    expect(
      within(panel).getByText(
        'Solo puedes ver las rutinas generadas de los programas que atiendes.',
      ),
    ).toBeInTheDocument()
    expect(within(panel).getByText('Cargando reporte de rutinas generadas…')).toBeInTheDocument()

    expect(await within(panel).findByText('Carlos Pérez')).toBeInTheDocument()
    expect(
      within(panel).queryByText(
        'Esta subsección estará disponible próximamente.',
      ),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(getGeneratedRoutinesReport).toHaveBeenCalledWith({
        programId: 1,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('solo ofrece en Rutinas generadas los programas que atiende el entrenador', async () => {
    renderSection()

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    const panel = screen.getByRole('tabpanel', { name: 'Rutinas generadas' })
    await within(panel).findByText('Carlos Pérez')
    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Programa del reporte de rutinas generadas',
      }),
    )

    expect(
      within(panel).getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('option', { name: 'Resistencia general' }),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()
  })

  it('solo ofrece clientes inscritos en programas que atiende el entrenador', async () => {
    renderSection()

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, undefined, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Cliente del reporte de progreso' }),
    )

    expect(screen.getByRole('option', { name: 'Ana Pérez' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Luis Martín' })).toBeInTheDocument()
    expect(
      screen.queryByRole('option', { name: 'Carmen López' }),
    ).not.toBeInTheDocument()
  })

  it('limita los filtros a programas atendidos y rutinas asignadas en ellos', async () => {
    renderSection()

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, undefined, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    expect(
      screen.getByRole('option', { name: 'Hipertrofia inicial' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'Resistencia general' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('option', { name: 'Preparación deportiva' }),
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por rutina' }),
    )
    expect(
      screen.getByRole('option', { name: 'Fuerza · Tren superior' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'Empuje y tracción' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'Circuito metabólico' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('option', { name: 'Rutina no atendida' }),
    ).not.toBeInTheDocument()
  })

  it('solicita el reporte con el cliente y los filtros elegidos', async () => {
    renderSection()

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, undefined, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia general' }))

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, 2, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por rutina' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Circuito metabólico' }))

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, 2, 8, undefined, undefined),
    )
  })

  it('abre el reporte con el cliente, programa y rutina recibidos', async () => {
    renderSection({ clientId: 15, programId: 2, routineId: 8 })

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, 2, 8, undefined, undefined),
    )
  })

  it('reinicia los filtros al cambiar de cliente', async () => {
    renderSection()

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, undefined, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia general' }))
    await waitFor(() =>
      expect(getProgressReport).toHaveBeenCalledWith(15, 2, undefined, undefined, undefined),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Cliente del reporte de progreso' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Luis Martín' }))

    await waitFor(() =>
      expect(getProgressReport).toHaveBeenLastCalledWith(
        16,
        undefined,
        undefined,
        undefined,
        undefined,
      ),
    )
  })

  it('muestra un aviso si no se puede cargar el reporte', async () => {
    getProgressReport.mockRejectedValueOnce(new Error('Sin conexión'))

    renderSection()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el reporte de progreso.',
    )
  })
})
