export type ReportBar = {
  label: string
  value: number
  detail?: string
}

type ReportBarChartProps = {
  title: string
  bars: ReportBar[]
  unit?: string
}

/** Gráfico de barras horizontal en CSS, compatible con la impresión a PDF. */
function ReportBarChart({ title, bars, unit = '' }: ReportBarChartProps) {
  const max = Math.max(1, ...bars.map((bar) => bar.value))

  return (
    <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      <h3 className="text-sm font-bold text-[#214c48]">{title}</h3>
      {bars.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#91a29f]">
          Sin datos para graficar.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {bars.map((bar) => (
            <li key={bar.label}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                <span className="font-semibold text-[#315652]">{bar.label}</span>
                <span className="font-bold text-[#00645d]">
                  {bar.value}
                  {unit}
                  {bar.detail ? ` · ${bar.detail}` : ''}
                </span>
              </div>
              <div
                role="img"
                aria-label={`${bar.label}: ${bar.value}${unit}`}
                className="h-2.5 overflow-hidden rounded-full bg-[#eef5f3]"
              >
                <div
                  className="h-full rounded-full bg-[#00a699]"
                  style={{ width: `${(bar.value / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default ReportBarChart
