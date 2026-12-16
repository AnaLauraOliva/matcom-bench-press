import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { GeneratedRoutinesReportPage } from '../../../domain/entities/GeneratedRoutinesReport'

const { getReport, exportPdf } = vi.hoisted(() => ({
  getReport: vi.fn(),
  exportPdf: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/reports/generatedRoutinesReportRepositoryFactory',
  () => ({
    createGeneratedRoutinesReportRepository: () => ({ getReport, exportPdf }),
  }),
)

import GeneratedRoutinesReport from './GeneratedRoutinesReport'

const PROGRAMS = [
  { id: 1, name: 'Hipertrofia inicial' },
  { id: 2, name: 'Resistencia general' },
]

const REPORT: GeneratedRoutinesReportPage = {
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
        exercisesNumber: 6,
      },
    },
    {
      routineId: 7,
      routineName: 'Empuje y tracción',
      creatorId: 4,
      creatorName: 'Ana Rodríguez',
      date: '2026-12-06T00:00:00.000Z',
      parameters: {
        strength: 0.7,
        cardio: 0.1,
        flexibility: 0.2,
        exercisesNumber: 5,
      },
    },
  ],
  total: 2,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 2,
    creatorsSummary: { 3: 1, 4: 1 },
    byMonth: [{ month: '2026-12', creatorsSummary: { 3: 1, 4: 1 } }],
  },
}

afterEach(() => {
  cleanup()
  getReport.mockReset()
  exportPdf.mockReset()
  vi.restoreAllMocks()
})

describe('GeneratedRoutinesReport', () => {
  it('muestra un aviso y no consulta si no hay programas', () => {
    render(<GeneratedRoutinesReport programs={[]} />)

    expect(
      screen.getByText('No hay programas disponibles para consultar este reporte.'),
    ).toBeInTheDocument()
    expect(getReport).not.toHaveBeenCalled()
  })

  it('muestra el mensaje de alcance de programas solo si se recibe', async () => {
    const message =
      'Solo puedes ver las rutinas generadas de los programas que atiendes.'
    getReport.mockResolvedValue(REPORT)

    const { unmount } = render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    expect(screen.queryByText(message)).not.toBeInTheDocument()
    unmount()

    render(
      <GeneratedRoutinesReport
        programs={PROGRAMS}
        programScopeMessage={message}
      />,
    )
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(await screen.findByText('Carlos Pérez')).toBeInTheDocument()
  })

  it('muestra el estado de carga y luego la tabla con creador, fecha y parámetros', async () => {
    let resolveReport: (value: GeneratedRoutinesReportPage) => void = () => {}
    getReport.mockReturnValueOnce(
      new Promise<GeneratedRoutinesReportPage>((resolve) => {
        resolveReport = resolve
      }),
    )

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)

    expect(
      screen.getByText('Cargando reporte de rutinas generadas…'),
    ).toBeInTheDocument()
    expect(getReport).toHaveBeenCalledWith({
      programId: 1,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    })

    resolveReport(REPORT)

    expect(await screen.findByText('Carlos Pérez')).toBeInTheDocument()
    expect(screen.getByText('Ana Rodríguez')).toBeInTheDocument()
    expect(
      screen.getByRole('table', { name: 'Rutinas generadas automáticamente' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/\d{2}\s+dic\s+2026/i)).toHaveLength(2)
    expect(screen.getAllByText('80%').length).toBeGreaterThan(0)
    expect(screen.getAllByText('20%').length).toBeGreaterThan(0)
    expect(screen.getAllByText('0%').length).toBeGreaterThan(0)
  })

  it('muestra el total y la evolución mensual del resumen con un gráfico lineal', async () => {
    getReport.mockResolvedValueOnce({
      ...REPORT,
      summary: {
        total: 5,
        creatorsSummary: { 3: 3, 4: 2 },
        byMonth: [
          { month: '2026-11', creatorsSummary: { 3: 2 } },
          { month: '2026-12', creatorsSummary: { 3: 1, 4: 2 } },
        ],
      },
    })

    const { container } = render(<GeneratedRoutinesReport programs={PROGRAMS} />)

    const summary = await screen.findByRole('region', {
      name: 'Resumen de rutinas generadas',
    })
    expect(
      within(summary).getByRole('article', {
        name: 'Total de rutinas generadas: 5',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Evolución mensual de rutinas generadas'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: /Evolución mensual de rutinas generadas/i,
      }),
    ).toBeInTheDocument()
    expect(container.querySelector('polyline')).toBeInTheDocument()

    const monthlyTable = screen.getByRole('table', {
      name: 'Rutinas generadas por mes',
    })
    expect(
      within(monthlyTable).queryByRole('columnheader', { name: 'Total' }),
    ).not.toBeInTheDocument()
    const novemberRow = within(monthlyTable)
      .getByText(/nov.*2026/i)
      .closest('tr')
    const decemberRow = within(monthlyTable)
      .getByText(/dic.*2026/i)
      .closest('tr')
    expect(within(novemberRow!).getByText('2')).toBeInTheDocument()
    expect(within(decemberRow!).getByText('3')).toBeInTheDocument()
  })

  it('cambia de programa y reinicia orden y página', async () => {
    getReport
      .mockResolvedValueOnce(REPORT)
      .mockResolvedValueOnce({
        ...REPORT,
        program: { id: 2, name: 'Resistencia general' },
      })

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    await screen.findByRole('table', { name: 'Rutinas generadas automáticamente' })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Programa del reporte de rutinas generadas',
      }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia general' }))

    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 2,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('ordena por fecha ascendente y luego por creador ascendente desde la primera página', async () => {
    getReport.mockResolvedValue(REPORT)

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    await screen.findByRole('table', { name: 'Rutinas generadas automáticamente' })

    fireEvent.click(screen.getByRole('button', { name: 'Fecha' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 1,
        sortBy: 'date',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    await screen.findByRole('button', { name: 'Creador' })
    fireEvent.click(screen.getByRole('button', { name: 'Creador' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        programId: 1,
        sortBy: 'creatorName',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('mantiene la tabla visible y muestra un indicador discreto mientras reordena', async () => {
    let resolveSorted: (value: GeneratedRoutinesReportPage) => void = () => {}
    getReport
      .mockResolvedValueOnce(REPORT)
      .mockReturnValueOnce(
        new Promise<GeneratedRoutinesReportPage>((resolve) => {
          resolveSorted = resolve
        }),
      )

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    await screen.findByRole('table', {
      name: 'Rutinas generadas automáticamente',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Fecha' }))

    expect(
      screen.getByRole('table', { name: 'Rutinas generadas automáticamente' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()
    expect(screen.queryByText('Cargando reporte de rutinas generadas…')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Actualizando resultados…')

    resolveSorted(REPORT)

    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()
  })

  it('pagina con los botones anterior y siguiente respetando los extremos', async () => {
    getReport.mockImplementation((query: { page?: number }) =>
      Promise.resolve({
        ...REPORT,
        total: 60,
        page: query.page ?? 1,
        totalPages: 3,
      }),
    )

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)

    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Página siguiente' }),
    ).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await waitFor(() => expect(screen.getByText('Página 2 de 3')).toBeInTheDocument())
    expect(getReport).toHaveBeenLastCalledWith({
      programId: 1,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 2,
      limit: 20,
    })
    expect(
      screen.getByRole('button', { name: 'Página anterior' }),
    ).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }))
    await waitFor(() => expect(screen.getByText('Página 1 de 3')).toBeInTheDocument())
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
      fileName: 'reporte-rutinas.pdf',
    })
    getReport.mockResolvedValue(REPORT)

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    await screen.findByRole('table', { name: 'Rutinas generadas automáticamente' })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() =>
      expect(exportPdf).toHaveBeenCalledWith({
        programId: 1,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 100,
      }),
    )
    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:reporte')
  })

  it('muestra una alerta si falla la exportación a PDF', async () => {
    getReport.mockResolvedValue(REPORT)
    exportPdf.mockRejectedValueOnce(new Error('Sin conexión'))

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    await screen.findByRole('table', { name: 'Rutinas generadas automáticamente' })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión')
  })

  it('muestra un aviso si falla la carga o si el programa no tiene rutinas', async () => {
    getReport.mockRejectedValueOnce(new Error('Sin conexión'))

    const { unmount } = render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el reporte de rutinas generadas.',
    )

    unmount()
    getReport.mockResolvedValueOnce({
      ...REPORT,
      routines: [],
      total: 0,
      totalPages: 0,
      summary: { total: 0, creatorsSummary: {}, byMonth: [] },
    })

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)
    expect(
      await screen.findByText(
        'No hay rutinas generadas automáticamente para este programa.',
      ),
    ).toBeInTheDocument()
  })

  it('ignora la respuesta tardía de un programa anterior al cambiar de programa', async () => {
    let resolveFirst: (value: GeneratedRoutinesReportPage) => void = () => {}
    let resolveSecond: (value: GeneratedRoutinesReportPage) => void = () => {}
    getReport
      .mockReturnValueOnce(
        new Promise<GeneratedRoutinesReportPage>((resolve) => {
          resolveFirst = resolve
        }),
      )
      .mockReturnValueOnce(
        new Promise<GeneratedRoutinesReportPage>((resolve) => {
          resolveSecond = resolve
        }),
      )

    render(<GeneratedRoutinesReport programs={PROGRAMS} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Programa del reporte de rutinas generadas',
      }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia general' }))
    await waitFor(() => expect(getReport).toHaveBeenCalledTimes(2))

    resolveSecond({
      ...REPORT,
      program: { id: 2, name: 'Resistencia general' },
      routines: [
        {
          ...REPORT.routines[0],
          routineId: 8,
          routineName: 'Circuito metabólico',
          creatorId: 4,
          creatorName: 'Ana Rodríguez',
        },
      ],
      total: 1,
    })
    expect(await screen.findByText('Ana Rodríguez')).toBeInTheDocument()

    resolveFirst(REPORT)
    await waitFor(() =>
      expect(screen.queryByText('Carlos Pérez')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Ana Rodríguez')).toBeInTheDocument()
  })
})
