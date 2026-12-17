/** Serie (rutina) representada en un gráfico de comparación. */
export type ComparisonChartSeries = {
  id: number
  name: string
  color: string
}

/** Fila de categoría con el porcentaje de cada rutina. */
export type ComparisonChartRow = {
  key: string
  label: string
  percentages: Record<number, number>
}

type ComparisonBarChartProps = {
  title: string
  description: string
  series: readonly ComparisonChartSeries[]
  rows: readonly ComparisonChartRow[]
}

function clampPercentage(value: number): number {
  return Math.max(0, Math.min(100, value))
}

/**
 * Gráfico SVG de barras agrupadas (una barra por rutina y categoría) con
 * leyenda y porcentaje visible en cada barra.
 */
function ComparisonBarChart({
  title,
  description,
  series,
  rows,
}: ComparisonBarChartProps) {
  if (rows.length === 0) {
    return (
      <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
        <h3 className="font-bold text-[#214c48]">{title}</h3>
        <p className="mt-1 text-xs text-[#91a29f]">{description}</p>
        <p className="py-8 text-center text-sm text-[#91a29f]">
          No hay datos para mostrar.
        </p>
      </article>
    )
  }

  const width = 460
  const topPadding = 4
  const rowHeight = 16 + series.length * 15 + 8
  const trackWidth = width - 46
  const height = topPadding + rows.length * rowHeight

  return (
    <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      <h3 className="font-bold text-[#214c48]">{title}</h3>
      <p className="mt-1 text-xs text-[#91a29f]">{description}</p>

      <ul
        aria-label="Leyenda del gráfico"
        className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#52716d]"
      >
        {series.map((item) => (
          <li key={item.id} className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.name}
          </li>
        ))}
      </ul>

      <div className="mt-4 min-w-0 overflow-x-auto print:overflow-visible">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          style={{ minWidth: 280 }}
          role="img"
          aria-label={`${title}: ${description}`}
        >
          {rows.map((row, rowIndex) => {
            const y = topPadding + rowIndex * rowHeight

            return (
              <g key={row.key}>
                <text
                  x="0"
                  y={y + 11}
                  fontSize="10"
                  fontWeight="600"
                  fill="#315652"
                >
                  {row.label}
                </text>
                {series.map((item, seriesIndex) => {
                  const percentage = clampPercentage(
                    row.percentages[item.id] ?? 0,
                  )
                  const yBar = y + 18 + seriesIndex * 15
                  const barWidth = (percentage / 100) * trackWidth

                  return (
                    <g key={item.id}>
                      <rect
                        x="0"
                        y={yBar}
                        width={trackWidth}
                        height="9"
                        rx="4"
                        fill="#edf4f3"
                      />
                      {percentage > 0 && (
                        <rect
                          x="0"
                          y={yBar}
                          width={Math.max(3, barWidth)}
                          height="9"
                          rx="4"
                          fill={item.color}
                        />
                      )}
                      <text
                        x={width}
                        y={yBar + 8}
                        textAnchor="end"
                        fontSize="9"
                        fontWeight="600"
                        fill="#52716d"
                      >
                        {row.percentages[item.id] ?? 0}%
                      </text>
                    </g>
                  )
                })}
              </g>
            )
          })}
        </svg>
      </div>
    </article>
  )
}

export default ComparisonBarChart
