import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PopularExercisesReport as PopularExercisesReportData } from '../../../domain/entities/PopularExercisesReport'

const { getReport, exportPdf } = vi.hoisted(() => ({
  getReport: vi.fn(),
  exportPdf: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/reports/popularExercisesReportRepositoryFactory',
  () => ({
    createPopularExercisesReportRepository: () => ({ getReport, exportPdf }),
  }),
)

import PopularExercisesReport from './PopularExercisesReport'

const PROGRAMS = [
  { id: 1, name: 'Hipertrofia inicial' },
  { id: 2, name: 'Resistencia general' },
]

const REPORT: PopularExercisesReportData = {
  program: { id: 1, name: 'Hipertrofia inicial' },
  totalFinalRoutines: 4,
  exercises: [
    {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      intensity: 'Alto',
      muscleGroups: [
        { id: 1, name: 'Pectorales' },
        { id: 3, name: 'Tríceps' },
      ],
      routinesCount: 4,
      usagePercentage: 100,
    },
    {
      rank: 2,
      exerciseId: 8,
      name: 'Remo con barra',
      intensity: 'Medio',
      muscleGroups: [{ id: 2, name: 'Espalda' }],
      routinesCount: 3,
      usagePercentage: 75,
    },
  ],
  summary: {
    totalFinalRoutines: 4,
    distinctExercises: 2,
    totalUses: 7,
    usageByIntensity: [
      { intensity: 'Bajo', exercises: 0, uses: 0, percentage: 0 },
      { intensity: 'Medio', exercises: 1, uses: 3, percentage: 42.9 },
      { intensity: 'Alto', exercises: 1, uses: 4, percentage: 57.1 },
    ],
    usageByMuscleGroup: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 1, uses: 4, percentage: 57.1 },
      { muscleGroupId: 2, name: 'Espalda', exercises: 1, uses: 3, percentage: 42.9 },
    ],
  },
}

afterEach(() => {
  cleanup()
  getReport.mockReset()
  exportPdf.mockReset()
  vi.restoreAllMocks()
})

beforeEach(() => {
  getReport.mockResolvedValue(REPORT)
})

describe('PopularExercisesReport', () => {
  it('muestra un aviso y no consulta si no hay programas', () => {
    render(<PopularExercisesReport programs={[]} />)

    expect(
      screen.getByText('No hay programas disponibles para consultar este reporte.'),
    ).toBeInTheDocument()
    expect(getReport).not.toHaveBeenCalled()
  })

  it('carga el ranking y los gráficos sin tablas duplicadas ni top 5', async () => {
    render(
      <PopularExercisesReport
        programs={PROGRAMS}
        programScopeMessage="Solo puedes ver los ejercicios populares de los programas que atiendes."
      />,
    )

    expect(
      screen.getByText('Solo puedes ver los ejercicios populares de los programas que atiendes.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Cargando reporte de ejercicios populares…'),
    ).toBeInTheDocument()
    expect(getReport).toHaveBeenCalledWith({
      programId: 1,
      limit: 10,
      sortBy: 'routinesCount',
      sortOrder: 'desc',
    })

    const table = await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })
    expect(within(table).getByText('Press de banca')).toBeInTheDocument()
    expect(within(table).getByText('Pectorales, Tríceps')).toBeInTheDocument()
    expect(within(table).getByText('100%')).toBeInTheDocument()
    expect(within(table).getByText('Remo con barra')).toBeInTheDocument()

    expect(
      screen.getByRole('img', { name: /Distribución de usos por intensidad/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Usos por grupo muscular:/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: /Porcentaje de rutinas que incluyen cada ejercicio:/,
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('table', { name: 'Usos por intensidad' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('table', { name: 'Usos por grupo muscular' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('table', {
        name: 'Cobertura de los ejercicios más usados',
      }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Top 5 de cada rutina')).not.toBeInTheDocument()
  })

  it('reordena en el backend y conserva el reporte visible mientras actualiza', async () => {
    render(<PopularExercisesReport programs={PROGRAMS} />)
    await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })

    let resolveSort: (value: PopularExercisesReportData) => void = () => {}
    getReport.mockReturnValueOnce(
      new Promise<PopularExercisesReportData>((resolve) => {
        resolveSort = resolve
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio' }))

    expect(getReport).toHaveBeenLastCalledWith({
      programId: 1,
      limit: 10,
      sortBy: 'name',
      sortOrder: 'asc',
    })
    expect(screen.getByRole('status')).toHaveTextContent('Actualizando resultados…')
    expect(
      screen.getByRole('table', {
        name: 'Ejercicios más usados en rutinas aprobadas del programa',
      }),
    ).toBeInTheDocument()

    resolveSort(REPORT)
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    )

    getReport.mockResolvedValueOnce(REPORT)
    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'desc',
      }),
    )
  })

  it('ordena localmente los grupos musculares del top 10 sin consultar al backend', async () => {
    render(<PopularExercisesReport programs={PROGRAMS} />)
    const table = await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })
    const exerciseNames = () =>
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[1].textContent)

    expect(exerciseNames()).toEqual(['Press de banca', 'Remo con barra'])
    expect(getReport).toHaveBeenCalledTimes(1)

    fireEvent.click(
      within(table).getByRole('button', { name: 'Grupos musculares' }),
    )

    expect(exerciseNames()).toEqual(['Remo con barra', 'Press de banca'])
    expect(getReport).toHaveBeenCalledTimes(1)

    fireEvent.click(
      within(table).getByRole('button', { name: 'Grupos musculares' }),
    )

    expect(exerciseNames()).toEqual(['Press de banca', 'Remo con barra'])
    expect(getReport).toHaveBeenCalledTimes(1)
  })

  it('ordena localmente por el puesto del top 10 sin consultar al backend', async () => {
    render(<PopularExercisesReport programs={PROGRAMS} />)
    const table = await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })
    const rows = () =>
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => {
          const cells = within(row).getAllByRole('cell')
          return { rank: cells[0].textContent, name: cells[1].textContent }
        })
    const rankButton = within(table).getByRole('button', { name: '#' })

    fireEvent.click(rankButton)

    expect(rows()).toEqual([
      { rank: '1', name: 'Press de banca' },
      { rank: '2', name: 'Remo con barra' },
    ])

    fireEvent.click(rankButton)

    expect(rows()).toEqual([
      { rank: '2', name: 'Remo con barra' },
      { rank: '1', name: 'Press de banca' },
    ])
    expect(getReport).toHaveBeenCalledTimes(1)
  })

  it('conserva el puesto estable de cada ejercicio aunque el backend reordene', async () => {
    render(<PopularExercisesReport programs={PROGRAMS} />)
    const table = await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })
    const rows = () =>
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => {
          const cells = within(row).getAllByRole('cell')
          return { rank: cells[0].textContent, name: cells[1].textContent }
        })

    getReport.mockResolvedValueOnce({
      ...REPORT,
      exercises: [
        { ...REPORT.exercises[1], rank: 1 },
        { ...REPORT.exercises[0], rank: 2 },
      ],
    })
    fireEvent.click(within(table).getByRole('button', { name: 'Ejercicio' }))

    await waitFor(() =>
      expect(rows()).toEqual([
        { rank: '2', name: 'Remo con barra' },
        { rank: '1', name: 'Press de banca' },
      ]),
    )

    fireEvent.click(
      within(table).getByRole('button', { name: 'Grupos musculares' }),
    )

    expect(rows()).toEqual([
      { rank: '2', name: 'Remo con barra' },
      { rank: '1', name: 'Press de banca' },
    ])
  })

  it('exporta el PDF con el programa y el orden actuales y descarga el archivo', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' })
    const createObjectURL = vi.fn().mockReturnValue('blob:reporte')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    exportPdf.mockResolvedValueOnce({
      content: blob,
      fileName: 'reporte-ejercicios-frecuentes-programa-1.pdf',
    })

    render(<PopularExercisesReport programs={PROGRAMS} />)
    await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() =>
      expect(exportPdf).toHaveBeenCalledWith({
        programId: 1,
        limit: 10,
        sortBy: 'routinesCount',
        sortOrder: 'desc',
      }),
    )
    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:reporte')
  })

  it('muestra una alerta si falla la exportación a PDF', async () => {
    exportPdf.mockRejectedValueOnce(new Error('Sin conexión'))

    render(<PopularExercisesReport programs={PROGRAMS} />)
    await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión')
  })

  it('cambia de programa y reinicia el orden', async () => {
    render(<PopularExercisesReport programs={PROGRAMS} />)
    await screen.findByRole('table', {
      name: 'Ejercicios más usados en rutinas aprobadas del programa',
    })

    getReport.mockResolvedValueOnce(REPORT)
    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'asc',
      }),
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Programa del reporte de ejercicios populares',
      }),
    )
    fireEvent.click(
      screen.getByRole('option', { name: 'Resistencia general' }),
    )

    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 2,
        limit: 10,
        sortBy: 'routinesCount',
        sortOrder: 'desc',
      }),
    )
  })

  it('muestra un aviso si falla la carga del reporte', async () => {
    getReport.mockRejectedValueOnce(new Error('Sin conexión'))

    render(<PopularExercisesReport programs={PROGRAMS} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el reporte de ejercicios populares.',
    )
  })

  it('muestra un aviso si el programa no tiene ejercicios en rutinas aprobadas', async () => {
    getReport.mockResolvedValueOnce({ ...REPORT, exercises: [] })

    render(<PopularExercisesReport programs={PROGRAMS} />)

    expect(
      await screen.findByText(
        'No hay ejercicios en rutinas aprobadas de este programa.',
      ),
    ).toBeInTheDocument()
  })
})
