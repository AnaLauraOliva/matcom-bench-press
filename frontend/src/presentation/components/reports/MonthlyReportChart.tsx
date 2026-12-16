import type { ReactNode } from 'react'

import ScrollArea from '../common/ScrollArea'

/** Serie representada en un gráfico mensual de reportes. */
export type MonthlyChartSeries = {
  key: string
  label: string
  color: string
}

/** Valores de cada serie para un mes concreto (`YYYY-MM`). */
export type MonthlyChartMonth = {
  month: string
  values: Record<string, number>
}

type MonthlyReportChartProps = {
  title: string
  description: string
  months: readonly MonthlyChartMonth[]
  series: readonly MonthlyChartSeries[]
  tableCaption: string
  variant?: 'bar' | 'line'
  aside?: ReactNode
}

function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  if (!year || !monthNumber) return month
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString(
    'es-ES',
    {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    },
  )
}

/**
 * Gráfico SVG mensual de barras (simples o apiladas) o líneas con leyenda y
 * tabla semántica equivalente para lectores de pantalla y consulta exacta.
 */
function MonthlyReportChart({
  title,
  description,
  months,
  series,
  tableCaption,
  variant = 'bar',
  aside,
}: MonthlyReportChartProps) {
  if (months.length === 0) {
    return (
      <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
        <h3 className="font-bold text-[#214c48]">{title}</h3>
        <p className="mt-1 text-xs text-[#91a29f]">{description}</p>
        <div className="mt-4 grid gap-6">
          <p className="py-8 text-center text-sm text-[#91a29f]">
            No hay datos mensuales para mostrar.
          </p>
          {aside}
        </div>
      </article>
    )
  }

  const isLine = variant === 'line'
  const totals = months.map((month) =>
    series.reduce((sum, item) => sum + (month.values[item.key] ?? 0), 0),
  )
  const maxValue = isLine
    ? Math.max(
        0,
        ...months.flatMap((month) =>
          series.map((item) => Math.max(0, month.values[item.key] ?? 0)),
        ),
      )
    : Math.max(0, ...totals)
  const niceMax = Math.max(2, Math.ceil(Math.max(maxValue, 1) / 2) * 2)
  const width = Math.max(360, months.length * 64 + 48)
  const height = 190
  const padding = { top: 22, right: 16, bottom: 32, left: 32 }
  const chartHeight = height - padding.top - padding.bottom
  const chartWidth = width - padding.left - padding.right
  const slotWidth = chartWidth / months.length
  const barWidth = Math.min(28, slotWidth * 0.52)
  const showTotal = series.length > 1
  const ticks = [0, niceMax / 2, niceMax]
  const xForMonth = (index: number) =>
    padding.left + index * slotWidth + slotWidth / 2

  return (
    <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      <h3 className="font-bold text-[#214c48]">{title}</h3>
      <p className="mt-1 text-xs text-[#91a29f]">{description}</p>

      {series.length > 1 && (
        <ul
          aria-label="Leyenda del gráfico"
          className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#52716d]"
        >
          {series.map((item) => (
            <li key={item.key} className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-6">
        <div className="min-w-0 overflow-x-auto print:overflow-visible">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-48 w-full"
            style={{ minWidth: width }}
            role="img"
            aria-label={`${title}: ${description}`}
          >
            {ticks.map((tick) => {
              const y =
                padding.top + chartHeight - (tick / niceMax) * chartHeight
              return (
                <g key={tick}>
                  <line
                    x1={padding.left}
                    x2={width - padding.right}
                    y1={y}
                    y2={y}
                    stroke="#e7efed"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padding.left - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="#8aa09d"
                  >
                    {Number.isInteger(tick) ? tick : tick.toFixed(1)}
                  </text>
                </g>
              )
            })}

            {isLine
              ? series.map((item) => {
                  const points = months.map((month, index) => {
                    const value = Math.max(0, month.values[item.key] ?? 0)
                    return {
                      x: xForMonth(index),
                      y:
                        padding.top +
                        chartHeight -
                        (value / niceMax) * chartHeight,
                      value,
                      month: month.month,
                    }
                  })

                  return (
                    <g key={item.key}>
                      <polyline
                        fill="none"
                        stroke={item.color}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={points
                          .map((point) => `${point.x},${point.y}`)
                          .join(' ')}
                      />
                      {points.map((point) => (
                        <g key={point.month}>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            fill="#ffffff"
                            stroke={item.color}
                            strokeWidth="2.5"
                          />
                          {series.length === 1 && point.value > 0 && (
                            <text
                              x={point.x}
                              y={point.y - 9}
                              textAnchor="middle"
                              fontSize="9"
                              fontWeight="700"
                              fill="#173f3d"
                            >
                              {point.value}
                            </text>
                          )}
                        </g>
                      ))}
                    </g>
                  )
                })
              : months.map((month, index) => {
                  const x =
                    padding.left +
                    index * slotWidth +
                    (slotWidth - barWidth) / 2
                  let yCursor = padding.top + chartHeight
                  const total = totals[index]

                  return (
                    <g key={month.month}>
                      {series.map((item) => {
                        const value = Math.max(0, month.values[item.key] ?? 0)
                        const segmentHeight = (value / niceMax) * chartHeight
                        if (segmentHeight <= 0) return null
                        yCursor -= segmentHeight
                        return (
                          <rect
                            key={item.key}
                            x={x}
                            y={yCursor}
                            width={barWidth}
                            height={segmentHeight}
                            rx={series.length === 1 ? 4 : 1.5}
                            fill={item.color}
                          />
                        )
                      })}

                      {total > 0 && (
                        <text
                          x={x + barWidth / 2}
                          y={yCursor - 5}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill="#173f3d"
                        >
                          {total}
                        </text>
                      )}
                      <text
                        x={x + barWidth / 2}
                        y={height - 10}
                        textAnchor="middle"
                        fontSize="8.5"
                        fill="#78908d"
                      >
                        {formatMonthLabel(month.month)}
                      </text>
                    </g>
                  )
                })}

            {isLine &&
              months.map((month, index) => (
                <text
                  key={month.month}
                  x={xForMonth(index)}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#78908d"
                >
                  {formatMonthLabel(month.month)}
                </text>
              ))}
          </svg>
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>

      <ScrollArea className="mt-5 overflow-x-auto">
        <table className="w-full min-w-64 text-left text-sm">
          <caption className="sr-only">{tableCaption}</caption>
          <thead>
            <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
              <th scope="col" className="px-3 py-2.5 font-bold">
                Mes
              </th>
              {series.map((item) => (
                <th key={item.key} scope="col" className="px-3 py-2.5 font-bold">
                  {item.label}
                </th>
              ))}
              {showTotal && (
                <th scope="col" className="px-3 py-2.5 font-bold">
                  Total
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {months.map((month, index) => (
              <tr
                key={month.month}
                className="border-b border-[#f0f4f3] last:border-0"
              >
                <th
                  scope="row"
                  className="px-3 py-2.5 font-semibold text-[#315652]"
                >
                  {formatMonthLabel(month.month)}
                </th>
                {series.map((item) => (
                  <td key={item.key} className="px-3 py-2.5 text-[#718783]">
                    {month.values[item.key] ?? 0}
                  </td>
                ))}
                {showTotal && (
                  <td className="px-3 py-2.5 font-semibold text-[#315652]">
                    {totals[index]}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
    </article>
  )
}

export default MonthlyReportChart
