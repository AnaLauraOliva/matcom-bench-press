import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  AdjustmentPerformanceReport,
  ExerciseAbandonmentReport,
  IntensityPerformanceReport,
} from '../../../domain/entities/AdminReports'

const mocks = vi.hoisted(() => ({
  getIntensityPerformance: vi.fn(),
  getExerciseAbandonment: vi.fn(),
  getAdjustmentPerformance: vi.fn(),
  downloadReportPdf: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/admin/adminReportRepositoryFactory',
  () => ({
    createAdminReportRepository: () => ({
      getIntensityPerformance: mocks.getIntensityPerformance,
      getExerciseAbandonment: mocks.getExerciseAbandonment,
      getAdjustmentPerformance: mocks.getAdjustmentPerformance,
      downloadReportPdf: mocks.downloadReportPdf,
    }),
  }),
)

import ProgramAnalysisReport from './ProgramAnalysisReport'

const PROGRAMS = [
  { id: 1, name: 'Hipertrofia' },
  { id: 2, name: 'Resistencia' },
]

function intensityReport(
  programId: number,
  programName: string,
  explanation: string,
): IntensityPerformanceReport {
  return {
    programs: [
      {
        programId,
        programName,
        sessions: 4,
        clients: 2,
        correlation: {
          coefficient: -0.982,
          strength: 'FUERTE',
          direction: 'NEGATIVA',
          dataPoints: 2,
          explanation,
        },
        byIntensity: [
          {
            intensity: 'BAJA',
            level: 1,
            clients: 2,
            plannedExercises: 4,
            completedExercises: 4,
            averagePerformance: 100,
          },
          {
            intensity: 'ALTA',
            level: 3,
            clients: 2,
            plannedExercises: 4,
            completedExercises: 1,
            averagePerformance: 25,
          },
        ],
        points: [],
      },
    ],
    comparison: [],
  }
}

const ABANDONMENT: ExerciseAbandonmentReport = {
  generatedAt: '2026-12-13T10:00:00.000Z',
  period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
  summary: {
    exercisesAnalyzed: 2,
    assignments: 5,
    abandonedAssignments: 3,
    abandonmentRate: 60,
  },
  exercises: [
    {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      creator: { id: 3, name: 'Carlos Pérez' },
      programs: [
        { id: 1, name: 'Hipertrofia' },
        { id: 2, name: 'Resistencia' },
      ],
      assignedClients: 5,
      abandonedClients: 3,
      abandonmentRate: 60,
    },
  ],
}

const ADJUSTMENTS: AdjustmentPerformanceReport = {
  rows: [
    {
      clientId: 9,
      clientName: 'Ana Pérez',
      locationId: 1,
      locationName: 'Sede Centro',
      programId: 1,
      programName: 'Hipertrofia',
      adjustmentRequests: 1,
      clientSessions: 2,
      clientAverage: 50,
      locationSessions: 4,
      locationAverage: 70,
      difference: -20,
      status: 'POR_DEBAJO',
    },
  ],
  byLocationProgram: [
    {
      locationId: 1,
      locationName: 'Sede Centro',
      programId: 1,
      programName: 'Hipertrofia',
      adjustedClients: 1,
      adjustedAverage: 50,
      locationAverage: 70,
      difference: -20,
    },
  ],
  summary: { total: 1, above: 0, equal: 0, below: 1, noData: 0 },
}

beforeEach(() => {
  mocks.getIntensityPerformance.mockReset()
  mocks.getIntensityPerformance.mockResolvedValue(
    intensityReport(1, 'Hipertrofia', 'A mayor intensidad, menor rendimiento.'),
  )
  mocks.getExerciseAbandonment.mockReset()
  mocks.getExerciseAbandonment.mockResolvedValue(ABANDONMENT)
  mocks.getAdjustmentPerformance.mockReset()
  mocks.getAdjustmentPerformance.mockResolvedValue(ADJUSTMENTS)
  mocks.downloadReportPdf.mockReset()
  mocks.downloadReportPdf.mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
})

function chooseAspect(label: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Aspecto a analizar' }))
  fireEvent.click(screen.getByRole('option', { name: label }))
}

describe('ProgramAnalysisReport', () => {
  it('muestra un aviso y no consulta si no hay programas', () => {
    render(<ProgramAnalysisReport programs={[]} />)

    expect(
      screen.getByText('No hay programas disponibles para consultar este reporte.'),
    ).toBeInTheDocument()
    expect(mocks.getIntensityPerformance).not.toHaveBeenCalled()
    expect(mocks.getExerciseAbandonment).not.toHaveBeenCalled()
    expect(mocks.getAdjustmentPerformance).not.toHaveBeenCalled()
  })

  it('consulta los tres reportes del programa y muestra solo el aspecto elegido', async () => {
    render(<ProgramAnalysisReport programs={PROGRAMS} />)

    expect(
      await screen.findByRole('heading', { name: 'Intensidad y desempeño' }),
    ).toBeInTheDocument()
    expect(mocks.getIntensityPerformance).toHaveBeenCalledWith({ programId: 1 })
    expect(mocks.getExerciseAbandonment).toHaveBeenCalledWith({ programId: 1 })
    expect(mocks.getAdjustmentPerformance).toHaveBeenCalledWith({ programId: 1 })

    expect(screen.getByText('-0.98')).toBeInTheDocument()
    expect(screen.getByText('Fuerte')).toBeInTheDocument()
    expect(screen.getByText('Negativa')).toBeInTheDocument()
    expect(
      screen.getByText('A mayor intensidad, menor rendimiento.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Rendimiento promedio por intensidad' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Baja')).toBeInTheDocument()
    expect(screen.getByText('Alta')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Abandono de ejercicios' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: 'Clientes con ajuste frente a su sede',
      }),
    ).not.toBeInTheDocument()

    chooseAspect('Abandono de ejercicios')

    expect(
      screen.getByRole('heading', { name: 'Abandono de ejercicios' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Intensidad y desempeño' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Press de banca')).toBeInTheDocument()
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()
    expect(screen.getByText('60.0 %')).toBeInTheDocument()
    expect(
      screen.getByRole('table', {
        name: 'Ejercicios con mayor tasa de abandono',
      }),
    ).toHaveTextContent('Press de banca')
    expect(
      screen.getByRole('button', { name: 'Exportar abandono' }),
    ).toBeEnabled()

    chooseAspect('Clientes con ajuste frente a su sede')

    expect(
      screen.getByRole('heading', {
        name: 'Clientes con ajuste frente a su sede',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Abandono de ejercicios' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('-20.0 pp')).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('table', {
          name: 'Desempeño de clientes con ajuste frente a su sede',
        }),
      ).getByText('Por debajo'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Comparación por sede/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Exportar ajustes' }),
    ).toBeEnabled()
  })

  it('ordena la tasa de abandono por su valor numérico', async () => {
    mocks.getExerciseAbandonment.mockResolvedValue({
      ...ABANDONMENT,
      exercises: [100, 50, 66.7].map((rate, index) => ({
        ...ABANDONMENT.exercises[0],
        rank: index + 1,
        exerciseId: 10 + index,
        name: `Ejercicio ${index + 1}`,
        abandonmentRate: rate,
      })),
    })
    render(<ProgramAnalysisReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Intensidad y desempeño' })

    chooseAspect('Abandono de ejercicios')

    const table = screen.getByRole('table', {
      name: 'Ejercicios con mayor tasa de abandono',
    })
    fireEvent.click(
      within(table).getByRole('button', { name: 'Ordenar por Tasa' }),
    )
    const rates = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell').at(-1)?.textContent)

    expect(rates).toEqual(['50.0 %', '66.7 %', '100.0 %'])
  })

  it('cambia de programa y vuelve a consultar los tres reportes', async () => {
    mocks.getIntensityPerformance.mockImplementation(
      (filters?: { programId?: number }) =>
        Promise.resolve(
          filters?.programId === 2
            ? intensityReport(2, 'Resistencia', 'Correlación del segundo programa.')
            : intensityReport(1, 'Hipertrofia', 'A mayor intensidad, menor rendimiento.'),
        ),
    )

    render(<ProgramAnalysisReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Intensidad y desempeño' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Programa del análisis de programas' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia' }))

    await waitFor(() =>
      expect(mocks.getIntensityPerformance).toHaveBeenLastCalledWith({
        programId: 2,
      }),
    )
    expect(mocks.getExerciseAbandonment).toHaveBeenLastCalledWith({
      programId: 2,
    })
    expect(mocks.getAdjustmentPerformance).toHaveBeenLastCalledWith({
      programId: 2,
    })
    expect(
      await screen.findByText('Correlación del segundo programa.'),
    ).toBeInTheDocument()
  })

  it('abre un modal con los programas a los que pertenece cada ejercicio', async () => {
    render(<ProgramAnalysisReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Intensidad y desempeño' })
    chooseAspect('Abandono de ejercicios')

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver programas de Press de banca' }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Programas del ejercicio',
    })
    expect(within(dialog).getByText('Hipertrofia')).toBeInTheDocument()
    expect(within(dialog).getByText('Resistencia')).toBeInTheDocument()

    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Cerrar programas del ejercicio',
      }),
    )
    expect(
      screen.queryByRole('dialog', { name: 'Programas del ejercicio' }),
    ).not.toBeInTheDocument()
  })

  it('exporta cada sección con su tab y el programa seleccionado', async () => {
    render(<ProgramAnalysisReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Intensidad y desempeño' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Exportar intensidad' }),
    )
    await waitFor(() =>
      expect(mocks.downloadReportPdf).toHaveBeenCalledWith(
        { tab: 'intensity', filters: { programId: 1 } },
        'MatCom-Analisis-Intensidad',
      ),
    )

    chooseAspect('Abandono de ejercicios')
    fireEvent.click(screen.getByRole('button', { name: 'Exportar abandono' }))
    await waitFor(() =>
      expect(mocks.downloadReportPdf).toHaveBeenCalledWith(
        { tab: 'abandonment', filters: { programId: 1 } },
        'MatCom-Analisis-Abandono',
      ),
    )

    chooseAspect('Clientes con ajuste frente a su sede')
    fireEvent.click(screen.getByRole('button', { name: 'Exportar ajustes' }))
    await waitFor(() =>
      expect(mocks.downloadReportPdf).toHaveBeenCalledWith(
        { tab: 'adjustments', filters: { programId: 1 } },
        'MatCom-Analisis-Ajustes',
      ),
    )
  })

  it('muestra un error si falla la carga de los reportes', async () => {
    mocks.getIntensityPerformance.mockRejectedValueOnce(new Error('Sin conexión'))

    render(<ProgramAnalysisReport programs={PROGRAMS} />)

    expect(
      await screen.findByText('No se pudo cargar el análisis del programa.'),
    ).toBeInTheDocument()
  })
})
