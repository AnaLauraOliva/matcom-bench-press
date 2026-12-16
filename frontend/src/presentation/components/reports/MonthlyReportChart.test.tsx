import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import MonthlyReportChart from './MonthlyReportChart'

afterEach(cleanup)

describe('MonthlyReportChart', () => {
  it('muestra título, gráfico accesible, leyenda y tabla mensual con totales', () => {
    render(
      <MonthlyReportChart
        title="Evolución mensual de validaciones"
        description="Aprobadas y rechazadas por mes"
        months={[
          {
            month: '2026-11',
            values: { approved: 2, rejected: 1 },
          },
          {
            month: '2026-12',
            values: { approved: 3, rejected: 0 },
          },
        ]}
        series={[
          { key: 'approved', label: 'Aprobadas', color: '#00a699' },
          { key: 'rejected', label: 'Rechazadas', color: '#d97777' },
        ]}
        tableCaption="Validaciones por mes"
      />,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Evolución mensual de validaciones',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Aprobadas y rechazadas por mes')).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: /Evolución mensual de validaciones: aprobadas y rechazadas por mes/i,
      }),
    ).toBeInTheDocument()

    const legend = screen.getByRole('list', { name: 'Leyenda del gráfico' })
    expect(within(legend).getByText('Aprobadas')).toBeInTheDocument()
    expect(within(legend).getByText('Rechazadas')).toBeInTheDocument()

    const table = screen.getByRole('table', { name: 'Validaciones por mes' })
    expect(
      within(table).getByRole('columnheader', { name: 'Mes' }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: 'Aprobadas' }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: 'Rechazadas' }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: 'Total' }),
    ).toBeInTheDocument()

    const novemberRow = within(table)
      .getByText(/nov.*2026/i)
      .closest('tr')
    expect(
      within(novemberRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['2', '1', '3'])

    const decemberRow = within(table)
      .getByText(/dic.*2026/i)
      .closest('tr')
    expect(
      within(decemberRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['3', '0', '3'])
  })

  it('dibuja una línea con puntos cuando se usa la variante lineal', () => {
    const { container } = render(
      <MonthlyReportChart
        title="Evolución mensual de rutinas generadas"
        description="Rutinas generadas por mes"
        months={[
          { month: '2026-11', values: { routines: 2 } },
          { month: '2026-12', values: { routines: 3 } },
        ]}
        series={[
          { key: 'routines', label: 'Rutinas generadas', color: '#00a699' },
        ]}
        tableCaption="Rutinas generadas por mes"
        variant="line"
      />,
    )

    expect(container.querySelector('polyline')).toBeInTheDocument()
    expect(container.querySelectorAll('svg circle')).toHaveLength(2)
    expect(screen.getByRole('table', { name: 'Rutinas generadas por mes' })).toBeInTheDocument()
  })

  it('avisa cuando no hay meses para graficar', () => {
    render(
      <MonthlyReportChart
        title="Evolución mensual"
        description="Sin datos"
        months={[]}
        series={[{ key: 'total', label: 'Total', color: '#00a699' }]}
        tableCaption="Totales por mes"
      />,
    )

    expect(
      screen.getByText('No hay datos mensuales para mostrar.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
