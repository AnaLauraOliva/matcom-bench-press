import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ValidatedRoutinesReportPage } from '../../../domain/entities/ValidatedRoutinesReport'

const { getReport, exportPdf } = vi.hoisted(() => ({
  getReport: vi.fn(),
  exportPdf: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/reports/validatedRoutinesReportRepositoryFactory',
  () => ({
    createValidatedRoutinesReportRepository: () => ({ getReport, exportPdf }),
  }),
)

import ValidatedRoutinesReport from './ValidatedRoutinesReport'

const VALIDATORS = [
  { id: 6, name: 'Satoru Gojo' },
  { id: 9, name: 'Miyuki Shirogane' },
]

const REPORT: ValidatedRoutinesReportPage = {
  validator: { id: 6, name: 'Satoru Gojo' },
  validations: [
    {
      validationId: 12,
      routineId: 3,
      routineName: 'Movilidad general',
      programs: [
        { id: 3, name: 'Movilidad y Bienestar' },
        { id: 4, name: 'Recuperación' },
      ],
      state: 'Aprobada',
      validationDate: '2026-12-10T00:00:00.000Z',
      observations: 'Cumple con los requisitos del programa',
    },
    {
      validationId: 9,
      routineId: 2,
      routineName: 'Fuerza tren inferior',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      state: 'Rechazada',
      validationDate: '2026-11-28T00:00:00.000Z',
      observations: 'Falta trabajo de flexibilidad',
    },
  ],
  total: 2,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 2,
    approved: 1,
    rejected: 1,
    byMonth: [
      { month: '2026-11', approved: 0, rejected: 1 },
      { month: '2026-12', approved: 1, rejected: 0 },
    ],
  },
}

afterEach(() => {
  cleanup()
  getReport.mockReset()
  exportPdf.mockReset()
  vi.restoreAllMocks()
})

describe('ValidatedRoutinesReport', () => {
  it('en modo jefe de sala muestra el aviso, no muestra selector y consulta sus validaciones', async () => {
    let resolveReport: (value: ValidatedRoutinesReportPage) => void = () => {}
    getReport.mockReturnValueOnce(
      new Promise<ValidatedRoutinesReportPage>((resolve) => {
        resolveReport = resolve
      }),
    )
    const notice = 'Estas son tus propias validaciones.'

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice={notice}
      />,
    )

    expect(screen.getByText(notice)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Cargando reporte de validaciones…')).toBeInTheDocument()
    expect(getReport).toHaveBeenCalledWith({
      validatorId: 6,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    })

    resolveReport(REPORT)

    expect(await screen.findByText('Movilidad general')).toBeInTheDocument()
    expect(
      screen.getByRole('table', {
        name: 'Rutinas validadas por el jefe de sala',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Programas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Programas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Movilidad y Bienestar, Recuperación'),
    ).toBeInTheDocument()
    expect(screen.getByText('Aprobada')).toBeInTheDocument()
    expect(screen.getByText('Rechazada')).toBeInTheDocument()
    expect(
      screen.queryByText('Cumple con los requisitos del programa'),
    ).not.toBeInTheDocument()
    expect(screen.getByText(/10\s+dic\s+2026/i)).toBeInTheDocument()
    expect(screen.getByText(/28\s+nov\s+2026/i)).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Leer las observaciones de Movilidad general',
      }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Movilidad general' }),
    ).toBeVisible()
    expect(
      screen.getByText('Observaciones de la validación'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Cumple con los requisitos del programa'),
    ).toBeInTheDocument()
  })

  it('abre el modal con Sin observaciones cuando la validación no tiene observaciones', async () => {
    getReport.mockResolvedValueOnce({
      ...REPORT,
      validations: [{ ...REPORT.validations[0], observations: '   ' }],
      total: 1,
    })

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Leer las observaciones de Movilidad general',
      }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Movilidad general' }),
    ).toBeVisible()
    expect(screen.getByText('Sin observaciones')).toBeInTheDocument()
  })

  it('muestra el resumen, la tasa de aprobación y la evolución mensual', async () => {
    getReport.mockResolvedValueOnce({
      ...REPORT,
      summary: {
        total: 5,
        approved: 4,
        rejected: 1,
        byMonth: [
          { month: '2026-11', approved: 1, rejected: 1 },
          { month: '2026-12', approved: 3, rejected: 0 },
        ],
      },
    })

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )

    const summary = await screen.findByRole('region', {
      name: 'Resumen de validaciones',
    })
    expect(
      within(summary).getByRole('article', {
        name: 'Total de validaciones: 5',
      }),
    ).toBeInTheDocument()
    expect(
      within(summary).getByRole('article', { name: 'Aprobadas: 4' }),
    ).toBeInTheDocument()
    expect(
      within(summary).getByRole('article', { name: 'Rechazadas: 1' }),
    ).toBeInTheDocument()
    expect(
      within(summary).getByRole('article', {
        name: 'Tasa de aprobación: 80%',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Evolución mensual de validaciones'),
    ).toBeInTheDocument()
    const monthlyHeading = screen.getByRole('heading', {
      name: 'Evolución mensual de validaciones',
    })
    const chartsCard = monthlyHeading.closest('article')
    expect(chartsCard).not.toBeNull()
    expect(
      within(chartsCard!).getByRole('img', {
        name: /Evolución mensual de validaciones/i,
      }),
    ).toBeInTheDocument()
    expect(
      within(chartsCard!).getByRole('img', {
        name: /4 aprobadas \(80%\).*1 rechazadas \(20%\)/i,
      }),
    ).toBeInTheDocument()
    expect(
      within(chartsCard!).getByRole('heading', {
        name: 'Distribución de validaciones',
      }),
    ).toBeInTheDocument()
    const distributionLegend = within(chartsCard!).getByRole('list', {
      name: 'Leyenda de distribución de validaciones',
    })
    expect(within(distributionLegend).getByText('Aprobadas')).toBeInTheDocument()
    expect(within(distributionLegend).getByText('4 (80%)')).toBeInTheDocument()
    expect(within(distributionLegend).getByText('Rechazadas')).toBeInTheDocument()
    expect(within(distributionLegend).getByText('1 (20%)')).toBeInTheDocument()

    const monthlyTable = screen.getByRole('table', {
      name: 'Validaciones por mes',
    })
    expect(
      within(monthlyTable).getByRole('columnheader', { name: 'Total' }),
    ).toBeInTheDocument()
    const novemberRow = within(monthlyTable)
      .getByText(/nov.*2026/i)
      .closest('tr')
    const decemberRow = within(monthlyTable)
      .getByText(/dic.*2026/i)
      .closest('tr')
    expect(
      within(novemberRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['1', '1', '2'])
    expect(
      within(decemberRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['3', '0', '3'])
  })

  it('en modo administrador muestra el selector y cambia de jefe de sala reiniciando orden y página', async () => {
    getReport.mockResolvedValue(REPORT)

    render(<ValidatedRoutinesReport mode="select" validators={VALIDATORS} />)

    expect(
      screen.getByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    ).toBeInTheDocument()
    await screen.findByRole('table', {
      name: 'Rutinas validadas por el jefe de sala',
    })
    expect(getReport).toHaveBeenLastCalledWith({
      validatorId: 6,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Observaciones' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'observations',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Miyuki Shirogane' }))

    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 9,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('en modo administrador avisa y no consulta si no hay jefes de sala', () => {
    render(<ValidatedRoutinesReport mode="select" validators={[]} />)

    expect(
      screen.getByText(
        'No hay jefes de sala disponibles para consultar este reporte.',
      ),
    ).toBeInTheDocument()
    expect(getReport).not.toHaveBeenCalled()
  })

  it('ordena por las columnas soportadas desde la primera página', async () => {
    getReport.mockResolvedValue(REPORT)

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    await screen.findByRole('table', {
      name: 'Rutinas validadas por el jefe de sala',
    })

    expect(
      screen.getByRole('columnheader', { name: 'Fecha de validación' }),
    ).toHaveAttribute('aria-sort', 'descending')

    fireEvent.click(
      screen.getByRole('button', { name: 'Fecha de validación' }),
    )
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'date',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )
    expect(
      screen.getByRole('columnheader', { name: 'Fecha de validación' }),
    ).toHaveAttribute('aria-sort', 'ascending')

    fireEvent.click(screen.getByRole('button', { name: 'Rutina' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'routineName',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Estado' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'state',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Observaciones' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'observations',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Observaciones' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'observations',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Programas' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'programs',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Programas' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'programs',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
      }),
    )
  })

  it('mantiene la tabla visible y muestra un indicador discreto mientras reordena', async () => {
    let resolveSorted: (value: ValidatedRoutinesReportPage) => void = () => {}
    getReport
      .mockResolvedValueOnce(REPORT)
      .mockReturnValueOnce(
        new Promise<ValidatedRoutinesReportPage>((resolve) => {
          resolveSorted = resolve
        }),
      )

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    await screen.findByRole('table', {
      name: 'Rutinas validadas por el jefe de sala',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Observaciones' }))

    expect(
      screen.getByRole('table', {
        name: 'Rutinas validadas por el jefe de sala',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Movilidad general')).toBeInTheDocument()
    expect(screen.queryByText('Cargando reporte de validaciones…')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Actualizando resultados…')

    resolveSorted(REPORT)

    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Movilidad general')).toBeInTheDocument()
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

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )

    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Página siguiente' }),
    ).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await waitFor(() =>
      expect(screen.getByText('Página 2 de 3')).toBeInTheDocument(),
    )
    expect(getReport).toHaveBeenLastCalledWith({
      validatorId: 6,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 2,
      limit: 20,
    })
    expect(
      screen.getByRole('button', { name: 'Página anterior' }),
    ).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }))
    await waitFor(() =>
      expect(screen.getByText('Página 1 de 3')).toBeInTheDocument(),
    )
  })

  it('exporta el PDF con el revisor y el orden actuales y descarga el archivo', async () => {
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
      fileName: 'reporte-validaciones.pdf',
    })
    getReport.mockResolvedValue(REPORT)

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    await screen.findByRole('table', {
      name: 'Rutinas validadas por el jefe de sala',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Observaciones' }))
    await waitFor(() =>
      expect(getReport).toHaveBeenLastCalledWith({
        validatorId: 6,
        sortBy: 'observations',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() =>
      expect(exportPdf).toHaveBeenCalledWith({
        validatorId: 6,
        sortBy: 'observations',
        sortOrder: 'asc',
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

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    await screen.findByRole('table', {
      name: 'Rutinas validadas por el jefe de sala',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión')
  })

  it('muestra un aviso si falla la carga o si no hay validaciones', async () => {
    getReport.mockRejectedValueOnce(new Error('Sin conexión'))

    const { unmount } = render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el reporte de validaciones.',
    )

    unmount()
    getReport.mockResolvedValueOnce({
      ...REPORT,
      validations: [],
      total: 0,
      totalPages: 0,
      summary: { total: 0, approved: 0, rejected: 0, byMonth: [] },
    })

    render(
      <ValidatedRoutinesReport
        mode="own"
        validator={VALIDATORS[0]}
        notice="Estas son tus propias validaciones."
      />,
    )
    expect(
      await screen.findByText(
        'No hay rutinas validadas por este jefe de sala.',
      ),
    ).toBeInTheDocument()
  })

  it('ignora la respuesta tardía de un jefe de sala anterior al cambiar de selector', async () => {
    let resolveFirst: (value: ValidatedRoutinesReportPage) => void = () => {}
    let resolveSecond: (value: ValidatedRoutinesReportPage) => void = () => {}
    getReport
      .mockReturnValueOnce(
        new Promise<ValidatedRoutinesReportPage>((resolve) => {
          resolveFirst = resolve
        }),
      )
      .mockReturnValueOnce(
        new Promise<ValidatedRoutinesReportPage>((resolve) => {
          resolveSecond = resolve
        }),
      )

    render(<ValidatedRoutinesReport mode="select" validators={VALIDATORS} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Jefe de sala del reporte de validaciones',
      }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Miyuki Shirogane' }))
    await waitFor(() => expect(getReport).toHaveBeenCalledTimes(2))

    resolveSecond({
      ...REPORT,
      validator: { id: 9, name: 'Miyuki Shirogane' },
      validations: [
        {
          ...REPORT.validations[0],
          validationId: 20,
          routineName: 'Rutina de Miyuki',
        },
      ],
      total: 1,
    })
    expect(await screen.findByText('Rutina de Miyuki')).toBeInTheDocument()

    resolveFirst(REPORT)
    await waitFor(() =>
      expect(screen.queryByText('Movilidad general')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('Rutina de Miyuki')).toBeInTheDocument()
  })
})
