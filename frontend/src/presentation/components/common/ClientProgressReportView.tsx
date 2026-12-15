import { useMemo, useState } from 'react'
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import type { ClientProgressReport } from '../../../domain/entities/ClientTraining'
import { formatDate } from '../../utils/formatDate'
import {
  sortProgressRows,
  type ProgressSortColumn,
  type SortDirection,
} from '../../utils/sortProgressRows'
import CustomSelect from './CustomSelect'
import ExportPdfButton from './ExportPdfButton'
import ScrollArea from './ScrollArea'
import {
  IntensityCompletionChart,
  SessionEvolutionChart,
} from './ClientProgressCharts'

/** Opción genérica de filtro para programa o rutina (ISP). */
export type ProgressFilterOption = {
  id: number
  name: string
}

/** Filtros activos del reporte de progreso. */
export type ProgressReportFilters = {
  programId?: number
  routineId?: number
  dateFrom?: string
  dateTo?: string
}

/** Métrica de abandono de un ejercicio (definida localmente al no existir en ClientTraining). */
export type AbandonedExerciseMetric = {
  exerciseId: number
  name: string
  creator: { name: string }
  programs: { name: string }[]
  rank: number
  assignedClients: number
  abandonedClients: number
  abandonmentRate: number
}

/** Reporte de abandono de ejercicios (definido localmente al no existir en ClientTraining). */
export type ExerciseAbandonmentReport = {
  period: { cutoffDate: string }
  summary: { abandonmentRate: number }
  exercises: AbandonedExerciseMetric[]
}

type AbandonmentSortColumn =
  | 'rank'
  | 'name'
  | 'creator'
  | 'assignedClients'
  | 'abandonedClients'
  | 'abandonmentRate'

const ABANDONMENT_SORT_STRATEGIES: Record<
  AbandonmentSortColumn,
  (a: AbandonedExerciseMetric, b: AbandonedExerciseMetric) => number
> = {
  rank: (a, b) => a.rank - b.rank,
  name: (a, b) => a.name.localeCompare(b.name),
  creator: (a, b) => a.creator.name.localeCompare(b.creator.name),
  assignedClients: (a, b) => a.assignedClients - b.assignedClients,
  abandonedClients: (a, b) => a.abandonedClients - b.abandonedClients,
  abandonmentRate: (a, b) => a.abandonmentRate - b.abandonmentRate,
}

type ClientProgressReportViewProps = {
  clientName: string
  programs: ProgressFilterOption[]
  routines: ProgressFilterOption[]
  report: ClientProgressReport | null
  abandonmentReport?: ExerciseAbandonmentReport | null
  selectedProgramId?: number
  selectedRoutineId?: number
  selectedDateFrom?: string
  selectedDateTo?: string
  isLoading?: boolean
  showExportButton?: boolean
  onFilterChange: (filters: ProgressReportFilters) => Promise<void> | void
}

/**
 * Vista reutilizable del reporte de progreso de un cliente.
 * Compartida por los paneles de Cliente, Entrenador y Administrador:
 * incluye filtros por programa, rutina y fechas, gráficos SVG, tabla
 * ordenable, top de abandono (RF-28) y exportación a PDF.
 */
export function ClientProgressReportView({
  clientName,
  programs,
  routines,
  report,
  abandonmentReport = null,
  selectedProgramId,
  selectedRoutineId,
  selectedDateFrom = '',
  selectedDateTo = '',
  isLoading = false,
  showExportButton = true,
  onFilterChange,
}: ClientProgressReportViewProps) {
  const [sortColumn, setSortColumn] = useState<ProgressSortColumn>('executedAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [abandonSortCol, setAbandonSortCol] =
    useState<AbandonmentSortColumn>('rank')
  const [abandonSortDir, setAbandonSortDir] = useState<SortDirection>('asc')

  const handleSort = (column: ProgressSortColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection(column === 'executedAt' ? 'desc' : 'asc')
    }
  }

  const handleAbandonSort = (column: AbandonmentSortColumn) => {
    if (abandonSortCol === column) {
      setAbandonSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setAbandonSortCol(column)
      setAbandonSortDir(column === 'abandonmentRate' ? 'desc' : 'asc')
    }
  }

  const sortedHistory = useMemo(() => {
    if (!report) return []
    return sortProgressRows(report.history, sortColumn, sortDirection)
  }, [report, sortColumn, sortDirection])

  const sortedAbandonment = useMemo(() => {
    if (!abandonmentReport) return []
    const comparator = ABANDONMENT_SORT_STRATEGIES[abandonSortCol]
    const factor = abandonSortDir === 'asc' ? 1 : -1
    return [...abandonmentReport.exercises].sort(
      (a, b) => comparator(a, b) * factor,
    )
  }, [abandonmentReport, abandonSortCol, abandonSortDir])

  const selectedProgramName =
    programs.find((program) => program.id === selectedProgramId)?.name ??
    'Todos los programas'

  const selectedRoutineName =
    routines.find((routine) => routine.id === selectedRoutineId)?.name ??
    'Todas las rutinas'

  const renderSortIcon = (active: boolean, direction: SortDirection) => {
    if (!active) {
      return <ArrowUpDown size={13} className="text-[#9bb2ae]" />
    }
    return direction === 'asc' ? (
      <ArrowUp size={13} className="text-[#00645d]" />
    ) : (
      <ArrowDown size={13} className="text-[#00645d]" />
    )
  }

  return (
    <div className="space-y-6">
      <div className="hidden border-b border-[#dce8e7] pb-4 print:block">
        <h2 className="text-xl font-extrabold text-[#004c4c]">
          MatCom Bench Press · Reporte de Progreso
        </h2>
        <p className="mt-1 text-xs text-[#52716d]">
          Cliente: {clientName} · Programa: {selectedProgramName} · Rutina:{' '}
          {selectedRoutineName}
          {selectedDateFrom ? ` · Desde: ${selectedDateFrom}` : ''}
          {selectedDateTo ? ` · Hasta: ${selectedDateTo}` : ''} · Emitido el{' '}
          {new Date().toISOString().slice(0, 10)}
        </p>
      </div>

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[#214c48]">
              Progreso de {clientName}
            </h2>
            <p className="mt-1 text-xs text-[#91a29f]">
              Filtra métricas por programa, rutina o fechas y ordena cualquier
              columna
            </p>
          </div>

          {showExportButton && (
            <ExportPdfButton documentTitle={`MatCom-Progreso-${clientName}`} />
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
          <CustomSelect
            value={selectedProgramId ? String(selectedProgramId) : ''}
            placeholder="Todos los programas"
            ariaLabel="Filtrar reporte por programa"
            options={[
              { value: '', label: 'Todos los programas' },
              ...programs.map((program) => ({
                value: String(program.id),
                label: program.name,
              })),
            ]}
            onChange={(value) =>
              void onFilterChange({
                programId: value ? Number(value) : undefined,
                routineId: selectedRoutineId,
                dateFrom: selectedDateFrom || undefined,
                dateTo: selectedDateTo || undefined,
              })
            }
          />

          <CustomSelect
            value={selectedRoutineId ? String(selectedRoutineId) : ''}
            placeholder="Todas las rutinas"
            ariaLabel="Filtrar reporte por rutina"
            options={[
              { value: '', label: 'Todas las rutinas' },
              ...routines.map((routine) => ({
                value: String(routine.id),
                label: routine.name,
              })),
            ]}
            onChange={(value) =>
              void onFilterChange({
                programId: selectedProgramId,
                routineId: value ? Number(value) : undefined,
                dateFrom: selectedDateFrom || undefined,
                dateTo: selectedDateTo || undefined,
              })
            }
          />

          <label className="flex items-center gap-2 rounded-xl border border-[#cedddb] bg-[#fbfdfd] px-3 py-2 text-xs font-semibold text-[#52716d]">
            <span className="shrink-0">Desde</span>
            <input
              type="date"
              aria-label="Fecha inicial del reporte"
              value={selectedDateFrom}
              max={selectedDateTo || undefined}
              onChange={(event) =>
                void onFilterChange({
                  programId: selectedProgramId,
                  routineId: selectedRoutineId,
                  dateFrom: event.target.value || undefined,
                  dateTo: selectedDateTo || undefined,
                })
              }
              className="min-w-0 flex-1 bg-transparent text-xs font-normal text-[#173f3d] outline-none"
            />
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-[#cedddb] bg-[#fbfdfd] px-3 py-2 text-xs font-semibold text-[#52716d]">
            <span className="shrink-0">Hasta</span>
            <input
              type="date"
              aria-label="Fecha final del reporte"
              value={selectedDateTo}
              min={selectedDateFrom || undefined}
              onChange={(event) =>
                void onFilterChange({
                  programId: selectedProgramId,
                  routineId: selectedRoutineId,
                  dateFrom: selectedDateFrom || undefined,
                  dateTo: event.target.value || undefined,
                })
              }
              className="min-w-0 flex-1 bg-transparent text-xs font-normal text-[#173f3d] outline-none"
            />
          </label>
        </div>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-sm text-[#718783]">
          Cargando reporte de progreso…
        </div>
      ) : (
        report && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Sesiones en el periodo
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                  {report.totalSessions}
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Finalización promedio
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#008d82]">
                  {report.averageCompletionRate}%
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Tiempo acumulado
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                  {report.totalMinutes} min
                </p>
              </article>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <IntensityCompletionChart metrics={report.byIntensity} />
              <SessionEvolutionChart history={report.history} />
            </section>

            <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="font-bold text-[#214c48]">
                  Detalle tabular de desempeño
                </h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Haz clic en los encabezados para ordenar los resultados
                </p>
              </div>

              {sortedHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#91a29f]">
                  No hay sesiones registradas para los filtros seleccionados.
                </p>
              ) : (
                <ScrollArea className="overflow-x-auto print:overflow-visible">
                  <table className="w-full min-w-160 text-left text-sm print:min-w-0">
                    <thead>
                      <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                        {(
                          [
                            ['executedAt', 'Fecha'],
                            ['routineName', 'Rutina'],
                            ['programName', 'Programa'],
                            ['durationMinutes', 'Duración'],
                            ['completedCount', 'Ejercicios'],
                            ['completionRate', 'Finalización'],
                          ] as const
                        ).map(([column, label]) => (
                          <th key={column} className="px-3 py-3 font-bold">
                            <button
                              type="button"
                              onClick={() => handleSort(column)}
                              className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                            >
                              <span>{label}</span>
                              {renderSortIcon(
                                sortColumn === column,
                                sortDirection,
                              )}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedHistory.map((row) => (
                        <tr
                          key={row.sessionId}
                          className="border-b border-[#f0f4f3] last:border-0"
                        >
                          <td className="px-3 py-3.5 text-[#718783]">
                            {formatDate(row.executedAt)}
                          </td>
                          <td className="px-3 py-3.5 font-semibold text-[#315652]">
                            {row.routineName}
                          </td>
                          <td className="px-3 py-3.5 text-[#718783]">
                            {row.programName}
                          </td>
                          <td className="px-3 py-3.5 text-[#718783]">
                            {row.durationMinutes} min
                          </td>
                          <td className="px-3 py-3.5 text-[#718783]">
                            {row.completedCount}/{row.totalCount}
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                row.completionRate >= 80
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {row.completionRate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              )}
            </section>

            {abandonmentReport && (
              <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
                      <AlertCircle size={18} />
                    </span>
                    <div>
                      <h3 className="font-bold text-[#214c48]">
                        Ejercicios con mayor tasa de abandono
                      </h3>
                      <p className="mt-0.5 text-xs text-[#91a29f]">
                        Ejercicios sin ejecución durante el último mes (corte{' '}
                        {formatDate(abandonmentReport.period.cutoffDate)})
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#f1f7f6] px-3 py-1 text-xs font-bold text-[#315652]">
                    Tasa global: {abandonmentReport.summary.abandonmentRate}%
                  </span>
                </div>

                {sortedAbandonment.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#91a29f]">
                    No se registran ejercicios abandonados en este periodo.
                  </p>
                ) : (
                  <ScrollArea className="overflow-x-auto">
                    <table className="w-full min-w-160 text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                          {(
                            [
                              ['rank', '#'],
                              ['name', 'Ejercicio'],
                              ['creator', 'Creador'],
                            ] as const
                          ).map(([col, label]) => (
                            <th key={col} className="px-3 py-3 font-bold">
                              <button
                                type="button"
                                onClick={() => handleAbandonSort(col)}
                                className="inline-flex items-center gap-1 uppercase hover:text-[#004c4c]"
                              >
                                <span>{label}</span>
                                {renderSortIcon(
                                  abandonSortCol === col,
                                  abandonSortDir,
                                )}
                              </button>
                            </th>
                          ))}
                          <th className="px-3 py-3 font-bold">Programas</th>
                          <th className="px-3 py-3 font-bold">
                            <button
                              type="button"
                              onClick={() =>
                                handleAbandonSort('abandonmentRate')
                              }
                              className="inline-flex items-center gap-1 uppercase hover:text-[#004c4c]"
                            >
                              <span>Abandono</span>
                              {renderSortIcon(
                                abandonSortCol === 'abandonmentRate',
                                abandonSortDir,
                              )}
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedAbandonment.map((item) => (
                          <tr
                            key={item.exerciseId}
                            className="border-b border-[#f0f4f3] last:border-0"
                          >
                            <td className="px-3 py-3.5 font-bold text-[#00645d]">
                              #{item.rank}
                            </td>
                            <td className="px-3 py-3.5 font-semibold text-[#315652]">
                              {item.name}
                            </td>
                            <td className="px-3 py-3.5 text-[#718783]">
                              {item.creator.name}
                            </td>
                            <td className="px-3 py-3.5 text-[#718783]">
                              {item.programs.map((p) => p.name).join(', ') ||
                                '—'}
                            </td>
                            <td className="px-3 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                  item.abandonmentRate >= 50
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {item.abandonmentRate}% (
                                {item.abandonedClients}/{item.assignedClients})
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </ScrollArea>
                )}
              </section>
            )}
          </>
        )
      )}
    </div>
  )
}

export default ClientProgressReportView
