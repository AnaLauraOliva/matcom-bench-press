import type { IntensityLevel } from '../../../domain/entities/Exercise'
import type { PopularExercisesReport } from '../../../domain/entities/PopularExercisesReport'

const INTENSITY_COLORS: Record<IntensityLevel, string> = {
  Bajo: '#b2d8d8',
  Medio: '#00a699',
  Alto: '#004c4c',
}

type BarDatum = {
  key: string
  label: string
  value: number
  valueLabel: string
}

function truncateLabel(label: string, maxLength = 34): string {
  return label.length > maxLength
    ? `${label.slice(0, maxLength - 1)}…`
    : label
}

function HorizontalBars({
  ariaLabel,
  data,
  color,
}: {
  ariaLabel: string
  data: readonly BarDatum[]
  color: string
}) {
  const width = 380
  const rowHeight = 30
  const topPadding = 4
  const height = topPadding + data.length * rowHeight

  return (
    <div className="min-w-0 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        style={{ minWidth: 280 }}
        role="img"
        aria-label={ariaLabel}
      >
        {data.map((item, index) => {
          const y = topPadding + index * rowHeight
          const barWidth = (Math.min(100, Math.max(0, item.value)) / 100) * width

          return (
            <g key={item.key}>
              <text
                x="0"
                y={y + 10}
                fontSize="9.5"
                fontWeight="600"
                fill="#315652"
              >
                {truncateLabel(item.label)}
              </text>
              <text
                x={width}
                y={y + 10}
                textAnchor="end"
                fontSize="9"
                fill="#78908d"
              >
                {item.valueLabel}
              </text>
              <rect
                x="0"
                y={y + 15}
                width={width}
                height="8"
                rx="4"
                fill="#edf4f3"
              />
              {item.value > 0 && (
                <rect
                  x="0"
                  y={y + 15}
                  width={Math.max(3, barWidth)}
                  height="8"
                  rx="4"
                  fill={color}
                />
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function IntensityUsageChart({
  entries,
}: {
  entries: PopularExercisesReport['summary']['usageByIntensity']
}) {
  const totalUses = entries.reduce((sum, entry) => sum + entry.uses, 0)

  if (totalUses <= 0) {
    return (
      <div className="rounded-xl bg-[#f7faf9] p-4">
        <p className="text-center text-xs text-[#91a29f]">
          No hay usos por intensidad para mostrar.
        </p>
      </div>
    )
  }

  const summaryText = entries
    .map((entry) => `${entry.intensity}: ${entry.uses} usos (${entry.percentage}%)`)
    .join(', ')
  const segments = entries.map((entry, index) => {
    const previousUses = entries
      .slice(0, index)
      .reduce((sum, item) => sum + item.uses, 0)
    return {
      entry,
      arc: (entry.uses / totalUses) * 100,
      offset: (previousUses / totalUses) * 100,
    }
  })

  return (
    <div className="grid content-center gap-4 @sm:grid-cols-[10rem_minmax(0,1fr)] @sm:items-center">
      <div className="relative mx-auto size-40">
        <svg
          viewBox="0 0 120 120"
          className="size-full -rotate-90"
          role="img"
          aria-label={`Distribución de usos por intensidad: ${summaryText}`}
        >
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            stroke="#e3ecea"
            strokeWidth="16"
          />
          {segments.map(({ entry, arc, offset }) => {
            if (entry.uses <= 0) return null

            return (
              <circle
                key={entry.intensity}
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke={INTENSITY_COLORS[entry.intensity]}
                strokeWidth="16"
                pathLength={100}
                strokeDasharray={arc >= 100 ? undefined : `${arc} ${100 - arc}`}
                strokeDashoffset={-offset}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-extrabold text-[#164b47]">
            {totalUses}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#78908d]">
            Usos
          </span>
        </div>
      </div>

      <ul
        aria-label="Leyenda de usos por intensidad"
        className="min-w-0 space-y-2 text-xs text-[#52716d]"
      >
        {entries.map((entry) => (
          <li
            key={entry.intensity}
            className="flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: INTENSITY_COLORS[entry.intensity] }}
              />
              {entry.intensity}
            </span>
            <span className="font-semibold text-[#315652]">
              {entry.uses} ({entry.percentage}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Tarjeta con el gráfico circular de usos por intensidad. */
function PopularExercisesCharts({
  report,
}: {
  report: PopularExercisesReport
}) {
  return (
    <article
      aria-label="Gráfico de usos por intensidad"
      className="min-w-0 @container grid gap-3 rounded-2xl border border-[#e3ecea] bg-white p-4 sm:p-5"
    >
      <hgroup>
        <h3 className="font-bold text-[#214c48]">Usos por intensidad</h3>
        <p className="mt-1 text-xs text-[#91a29f]">
          Participación de cada intensidad en el total de usos
        </p>
      </hgroup>
      <IntensityUsageChart entries={report.summary.usageByIntensity} />
    </article>
  )
}

/** Tarjeta con el gráfico de usos por grupo muscular. */
export function PopularMuscleGroupsChart({
  report,
}: {
  report: PopularExercisesReport
}) {
  const muscleGroups = [...report.summary.usageByMuscleGroup].sort(
    (a, b) => b.uses - a.uses || a.name.localeCompare(b.name, 'es'),
  )

  return (
    <article
      aria-label="Gráfico de usos por grupo muscular"
      className="min-w-0 grid gap-3 rounded-2xl border border-[#e3ecea] bg-white p-4 sm:p-5"
    >
      <hgroup>
        <h3 className="font-bold text-[#214c48]">Usos por grupo muscular</h3>
        <p className="mt-1 text-xs text-[#91a29f]">
          Grupos musculares ordenados de mayor a menor uso
        </p>
      </hgroup>
      {muscleGroups.length === 0 ? (
        <p className="rounded-xl bg-[#f7faf9] p-4 text-center text-xs text-[#91a29f]">
          No hay usos por grupo muscular para mostrar.
        </p>
      ) : (
        <HorizontalBars
          ariaLabel={`Usos por grupo muscular: ${muscleGroups
            .map(
              (group) =>
                `${group.name}: ${group.uses} usos (${group.percentage}%)`,
            )
            .join(', ')}`}
          color="#00a699"
          data={muscleGroups.map((group) => ({
            key: String(group.muscleGroupId),
            label: group.name,
            value: group.percentage,
            valueLabel: `${group.uses} usos (${group.percentage}%)`,
          }))}
        />
      )}
    </article>
  )
}

/** Tarjeta con el gráfico de cobertura de los ejercicios más usados. */
export function PopularExercisesCoverageChart({
  report,
}: {
  report: PopularExercisesReport
}) {
  const topExercises = [...report.exercises]
    .sort(
      (a, b) =>
        b.usagePercentage - a.usagePercentage ||
        b.routinesCount - a.routinesCount ||
        a.name.localeCompare(b.name, 'es'),
    )
    .slice(0, 10)

  return (
    <article
      aria-label="Gráfico de cobertura de los ejercicios más usados"
      className="min-w-0 grid gap-3 rounded-2xl border border-[#e3ecea] bg-white p-4 sm:p-5"
    >
      <hgroup>
        <h3 className="font-bold text-[#214c48]">
          Cobertura de los más usados
        </h3>
        <p className="mt-1 text-xs text-[#91a29f]">
          Porcentaje de rutinas aprobadas que incluyen cada ejercicio
        </p>
      </hgroup>
      {topExercises.length === 0 ? (
        <p className="rounded-xl bg-[#f7faf9] p-4 text-center text-xs text-[#91a29f]">
          No hay ejercicios para mostrar.
        </p>
      ) : (
        <HorizontalBars
          ariaLabel={`Porcentaje de rutinas que incluyen cada ejercicio: ${topExercises
            .map(
              (exercise) =>
                `${exercise.name}: ${exercise.usagePercentage}%`,
            )
            .join(', ')}`}
          color="#004c4c"
          data={topExercises.map((exercise, index) => ({
            key: String(exercise.exerciseId),
            label: `${index + 1}. ${exercise.name}`,
            value: exercise.usagePercentage,
            valueLabel: `${exercise.usagePercentage}%`,
          }))}
        />
      )}
    </article>
  )
}

export default PopularExercisesCharts
