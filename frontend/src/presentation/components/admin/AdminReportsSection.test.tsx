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
    mocks.getGeneratedRoutines.mockResolvedValue(GENERATED)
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

  it('cambia a rutinas generadas y descarga su PDF con sus filtros', async () => {
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    expect(await screen.findByText('Rutina A')).toBeInTheDocument()
    expect(screen.getByText('Zoe Entrenadora')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() =>
      expect(mocks.downloadReportPdf).toHaveBeenCalledWith(
        {
          tab: 'generated',
          programId: 1,
          filters: { dateFrom: undefined, dateTo: undefined },
        },
        'MatCom-Reportes-Rutinas generadas',
      ),
    )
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

  it('no consulta ni exporta rutinas generadas sin un programa', async () => {
    mocks.getPrograms.mockResolvedValue([])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Rutinas generadas' }))

    expect(
      await screen.findByText(
        'No hay programas registrados para consultar este reporte.',
      ),
    ).toBeInTheDocument()
    expect(mocks.getGeneratedRoutines).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() => expect(mocks.downloadReportPdf).not.toHaveBeenCalled())
  })

  it('no consulta ni exporta la comparación con menos de dos rutinas', async () => {
    mocks.getRoutines.mockResolvedValue([{ id: 1, name: 'Rutina A' }])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Comparación de rutinas' }))

    expect(
      await screen.findByText('Selecciona al menos dos rutinas para comparar.'),
    ).toBeInTheDocument()
    expect(mocks.getRoutineComparison).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() => expect(mocks.downloadReportPdf).not.toHaveBeenCalled())
  })

  it('no consulta ni exporta validaciones sin revisores', async () => {
    mocks.getValidators.mockResolvedValue([])
    render(<AdminReportsSection />)
    await screen.findByText('Progreso por cliente')

    fireEvent.click(screen.getByRole('tab', { name: 'Validaciones' }))

    expect(
      await screen.findByText(
        'No hay revisores registrados para consultar este reporte.',
      ),
    ).toBeInTheDocument()
    expect(mocks.getValidations).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() => expect(mocks.downloadReportPdf).not.toHaveBeenCalled())
  })
})
