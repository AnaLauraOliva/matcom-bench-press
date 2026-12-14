import type {
  IntensityProgressMetric,
  SessionProgressRow,
} from '../../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../../domain/entities/Exercise'

/** Columnas ordenables en la tabla de resultados de progreso. */
export type ProgressSortColumn =
  | 'executedAt'
  | 'routineName'
  | 'programName'
  | 'durationMinutes'
  | 'completedCount'
  | 'completionRate'

/** Dirección de ordenamiento de la tabla. */
export type SortDirection = 'asc' | 'desc'

/**
 * Estrategias de comparación por columna (patrón Strategy + OCP).
 * Permite ordenar cada columna según las necesidades del usuario sin
 * condicionales repetitivos.
 */
const PROGRESS_SORT_STRATEGIES: Record<
  ProgressSortColumn,
  (a: SessionProgressRow, b: SessionProgressRow) => number
> = {
  executedAt: (a, b) => a.executedAt.localeCompare(b.executedAt),
  routineName: (a, b) => a.routineName.localeCompare(b.routineName),
  programName: (a, b) => a.programName.localeCompare(b.programName),
  durationMinutes: (a, b) => a.durationMinutes - b.durationMinutes,
  completedCount: (a, b) => a.completedCount - b.completedCount,
  completionRate: (a, b) => a.completionRate - b.completionRate,
}

/** Ordena una copia inmutable de las filas del reporte según columna y dirección. */
export function sortProgressRows(
  rows: SessionProgressRow[],
  column: ProgressSortColumn,
  direction: SortDirection,
): SessionProgressRow[] {
  const comparator = PROGRESS_SORT_STRATEGIES[column]
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => comparator(a, b) * factor)
}

const INTENSITY_BAR_COLORS: Record<IntensityLevel, string> = {
  Bajo: '#00a699',
  Medio: '#00645d',
  Alto: '#004c4c',
}

/**
 * Gráfico SVG de barras horizontales que compara la tasa de finalización
 * de los ejercicios clasificados por nivel de intensidad.
 */
export function IntensityCompletionChart({
  metrics,
}: {
  metrics: IntensityProgressMetric[]
}) {
  return (
    <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      <h3 className="font-bold text-[#214c48]">
        Desempeño por nivel de intensidad
      </h3>
      <p className="mt-1 text-xs text-[#91a29f]">
        Comparación de tasas de finalización según la exigencia del ejercicio
      </p>

      <div className="mt-5 space-y-4">
        {metrics.map((item) => {
          const barWidth = Math.max(0, Math.min(100, item.completionRate))
          const barColor = INTENSITY_BAR_COLORS[item.intensity]

          return (
            <div key={item.intensity} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#315652]">
                  Intensidad {item.intensity}
                </span>
                <span className="text-[#718783]">
                  {item.completedExercises}/{item.totalExercises} ejercicios ·{' '}
                  <strong className="text-[#004c4c]">
                    {item.completionRate}%
                  </strong>
                </span>
              </div>

              <svg
                viewBox="0 0 100 6"
                className="h-3 w-full overflow-hidden rounded-full"
                role="img"
                aria-label={`Intensidad ${item.intensity}: ${item.completionRate}% de finalización`}
              >
                <rect x="0" y="0" width="100" height="6" rx="3" fill="#edf4f2" />
                <rect
                  x="0"
                  y="0"
                  width={barWidth}
                  height="6"
                  rx="3"
                  fill={barColor}
                />
              </svg>
            </div>
          )
        })}
      </div>
    </article>
  )
}

/**
 * Gráfico SVG de evolución temporal que muestra el porcentaje de
 * cumplimiento alcanzado en cada sesión registrada.
 */
export function SessionEvolutionChart({
  history,
}: {
  history: SessionProgressRow[]
}) {
  const ordered = [...history]
    .sort((a, b) => a.executedAt.localeCompare(b.executedAt))
    .slice(-8)

  if (ordered.length === 0) {
    return (
      <article className="flex flex-col justify-center rounded-2xl border border-[#e3ecea] bg-white p-5 text-center sm:p-6">
        <h3 className="font-bold text-[#214c48]">Evolución por sesión</h3>
        <p className="mt-2 text-xs text-[#91a29f]">
          Registra al menos una sesión para visualizar la tendencia de
          cumplimiento.
        </p>
      </article>
    )
  }

  const width = 420
  const height = 160
  const paddingX = 28
  const paddingTop = 18
  const paddingBottom = 28
  const chartHeight = height - paddingTop - paddingBottom
  const slotWidth = (width - paddingX * 2) / ordered.length
  const barWidth = Math.min(28, slotWidth * 0.58)

  return (
    <article className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      <h3 className="font-bold text-[#214c48]">Evolución por sesión</h3>
      <p className="mt-1 text-xs text-[#91a29f]">
        Porcentaje de cumplimiento en las últimas {ordered.length} sesiones
      </p>

      <div className="mt-4 overflow-x-auto print:overflow-visible">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full min-w-80 print:min-w-0"
          role="img"
          aria-label="Gráfico de evolución de cumplimiento por sesión"
        >
          {[0, 50, 100].map((tick) => {
            const y = paddingTop + chartHeight - (tick / 100) * chartHeight
            return (
              <g key={tick}>
                <line
                  x1={paddingX}
                  x2={width - paddingX}
                  y1={y}
                  y2={y}
                  stroke="#e7efed"
                  strokeDasharray="3 3"
                />
                <text x={4} y={y + 3} fontSize="9" fill="#8aa09d">
                  {tick}%
                </text>
              </g>
            )
          })}

          {ordered.map((row, index) => {
            const barH = Math.max(4, (row.completionRate / 100) * chartHeight)
            const x =
              paddingX + index * slotWidth + (slotWidth - barWidth) / 2
            const y = paddingTop + chartHeight - barH

            return (
              <g key={row.sessionId}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="5"
                  fill={row.completionRate >= 80 ? '#008d82' : '#5aa69e'}
                />
                <text
                  x={x + barWidth / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="#173f3d"
                >
                  {row.completionRate}%
                </text>
                <text
                  x={x + barWidth / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#78908d"
                >
                  {row.executedAt.slice(5)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </article>
  )
}