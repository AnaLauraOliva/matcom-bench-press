type ValidationOutcomeChartProps = {
  approved: number
  rejected: number
}

/**
 * Gráfico circular de aprobadas y rechazadas con porcentajes y cantidades.
 * Los porcentajes visibles se complementan para sumar siempre 100 %.
 */
function ValidationOutcomeChart({
  approved,
  rejected,
}: ValidationOutcomeChartProps) {
  const total = approved + rejected

  if (total <= 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl bg-[#f7faf9] p-4">
        <p className="text-center text-xs text-[#91a29f]">
          No hay validaciones para mostrar.
        </p>
      </div>
    )
  }

  const approvedRate = Math.round((approved / total) * 100)
  const rejectedRate = 100 - approvedRate
  const approvedArc = (approved / total) * 100
  const rejectedArc = (rejected / total) * 100

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-xl bg-[#f7faf9] p-4 sm:flex-row lg:flex-col">
      <div className="relative size-32 shrink-0">
        <svg
          viewBox="0 0 120 120"
          className="size-full -rotate-90"
          role="img"
          aria-label={`Distribución de validaciones: ${approved} aprobadas (${approvedRate}%) y ${rejected} rechazadas (${rejectedRate}%)`}
        >
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            stroke="#e3ecea"
            strokeWidth="16"
          />
          {approved > 0 && (
            <circle
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke="#00a699"
              strokeWidth="16"
              pathLength={100}
              strokeDasharray={
                approvedArc >= 100
                  ? undefined
                  : `${approvedArc} ${100 - approvedArc}`
              }
            />
          )}
          {rejected > 0 && (
            <circle
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke="#d97777"
              strokeWidth="16"
              pathLength={100}
              strokeDasharray={
                rejectedArc >= 100
                  ? undefined
                  : `${rejectedArc} ${100 - rejectedArc}`
              }
              strokeDashoffset={-approvedArc}
            />
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold text-[#164b47]">
            {approvedRate}%
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#78908d]">
            Aprobadas
          </span>
        </div>
      </div>

      <div className="w-full min-w-0">
        <h4 className="text-center text-xs font-bold text-[#214c48] lg:text-left">
          Distribución de validaciones
        </h4>
        <ul
          aria-label="Leyenda de distribución de validaciones"
          className="mt-3 space-y-2 text-xs text-[#52716d]"
        >
          <li className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[#00a699]"
              />
              Aprobadas
            </span>
            <span className="font-semibold text-[#315652]">
              {approved} ({approvedRate}%)
            </span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[#d97777]"
              />
              Rechazadas
            </span>
            <span className="font-semibold text-[#315652]">
              {rejected} ({rejectedRate}%)
            </span>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default ValidationOutcomeChart
