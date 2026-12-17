import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileDown,
  Loader2,
} from 'lucide-react'

import { DownloadPopularExercisesReportPdf } from '../../../application/use-cases/reports/DownloadPopularExercisesReportPdf'
import { GetPopularExercisesReport } from '../../../application/use-cases/reports/GetPopularExercisesReport'
import type {
  PopularExercisesReport as PopularExercisesReportData,
  PopularExercisesReportSortField,
  PopularExercisesReportSortOrder,
} from '../../../domain/entities/PopularExercisesReport'
import { createPopularExercisesReportRepository } from '../../../infrastructure/repositories/reports/popularExercisesReportRepositoryFactory'
import { downloadBlob } from '../../utils/downloadFile'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import type { ReportProgramOption } from './GeneratedRoutinesReport'
import PopularExercisesCharts, {
  PopularExercisesCoverageChart,
  PopularMuscleGroupsChart,
} from './PopularExercisesCharts'

const reportRepository = createPopularExercisesReportRepository()
const getPopularExercisesReport = new GetPopularExercisesReport(reportRepository)
const downloadPopularExercisesReportPdf =
  new DownloadPopularExercisesReportPdf(reportRepository)

const TOP_LIMIT = 10
const LOAD_ERROR = 'No se pudo cargar el reporte de ejercicios populares.'
const EXPORT_ERROR = 'No se pudo exportar el reporte a PDF.'

type LocalSortField = 'rank' | 'muscleGroups'
type SortableField = PopularExercisesReportSortField | LocalSortField

const COLUMNS: ReadonlyArray<{
  field: SortableField
  label: string
}> = [
  { field: 'rank', label: '#' },
  { field: 'name', label: 'Ejercicio' },
  { field: 'muscleGroups', label: 'Grupos musculares' },
  { field: 'intensity', label: 'Intensidad' },
  { field: 'routinesCount', label: 'Rutinas' },
  { field: 'usagePercentage', label: '% de uso' },
]

type PopularExercisesReportProps = {
  /** Programas que el panel actual permite consultar. */
  programs: readonly ReportProgramOption[]
  /** Aclaración opcional bajo el título Programa; se omite si no se indica. */
  programScopeMessage?: string
}

function SortIcon({
  active,
  direction,
}: {
  active: boolean
  direction: PopularExercisesReportSortOrder
}) {
  if (!active) {
    return <ArrowUpDown size={13} aria-hidden="true" className="text-[#9bb2ae]" />
  }

  return direction === 'asc' ? (
    <ArrowUp size={13} aria-hidden="true" className="text-[#00645d]" />
  ) : (
    <ArrowDown size={13} aria-hidden="true" className="text-[#00645d]" />
  )
}

/**
 * Reporte reutilizable de ejercicios populares de un programa.
 *
 * Muestra el top 10 general con ordenamiento y exportación a PDF y los
 * gráficos agregados del backend. El componente no conoce roles: quien lo
 * monta decide qué programas ofrece.
 */
function PopularExercisesReport({
  programs,
  programScopeMessage,
}: PopularExercisesReportProps) {
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>()
  const [sortBy, setSortBy] =
    useState<PopularExercisesReportSortField>('routinesCount')
  const [sortOrder, setSortOrder] =
    useState<PopularExercisesReportSortOrder>('desc')
  const [localSort, setLocalSort] = useState<{
    field: LocalSortField
    order: PopularExercisesReportSortOrder
  } | null>(null)
  const [loaded, setLoaded] = useState<{
    key: string
    scopeKey: string
    report: PopularExercisesReportData | null
    error: string | null
  } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const activeProgramId =
    selectedProgramId !== undefined &&
    programs.some((program) => program.id === selectedProgramId)
      ? selectedProgramId
      : programs[0]?.id

  const scopeKey =
    activeProgramId === undefined ? null : String(activeProgramId)
  const queryKey = [scopeKey ?? 'none', sortBy, sortOrder].join('|')
  const isLoading = activeProgramId !== undefined && loaded?.key !== queryKey
  const isRefreshing =
    isLoading &&
    loaded !== null &&
    loaded.report !== null &&
    loaded.scopeKey === scopeKey
  const isInitialLoading = isLoading && !isRefreshing
  const report = isInitialLoading ? null : (loaded?.report ?? null)
  const loadError = isLoading ? null : (loaded?.error ?? null)

  useEffect(() => {
    if (activeProgramId === undefined) return

    let isMounted = true

    getPopularExercisesReport
      .execute({
        programId: activeProgramId,
        limit: TOP_LIMIT,
        sortBy,
        sortOrder,
      })
      .then((loadedReport) => {
        if (isMounted) {
          setLoaded({
            key: queryKey,
            scopeKey: String(activeProgramId),
            report: loadedReport,
            error: null,
          })
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoaded({
            key: queryKey,
            scopeKey: String(activeProgramId),
            report: null,
            error: LOAD_ERROR,
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [activeProgramId, sortBy, sortOrder, queryKey])

  if (programs.length === 0) {
    return (
      <SectionCard>
        <p className="py-8 text-center text-sm text-[#91a29f]">
          No hay programas disponibles para consultar este reporte.
        </p>
      </SectionCard>
    )
  }

  const handleProgramChange = (value: string) => {
    setSelectedProgramId(Number(value))
    setSortBy('routinesCount')
    setSortOrder('desc')
    setLocalSort(null)
  }

  const handleSort = (field: SortableField) => {
    if (field === 'rank' || field === 'muscleGroups') {
      setLocalSort((current) =>
        current?.field === field
          ? { field, order: current.order === 'asc' ? 'desc' : 'asc' }
          : { field, order: 'asc' },
      )
      return
    }
    setLocalSort(null)
    if (sortBy === field) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortOrder(
        field === 'routinesCount' || field === 'usagePercentage' ? 'desc' : 'asc',
      )
    }
  }

  // El backend renumera `rank` según el orden solicitado; el puesto del top 10
  // se calcula por popularidad para que el número viaje con su ejercicio.
  const rankById = new Map(
    report
      ? [...report.exercises]
          .sort(
            (left, right) =>
              right.routinesCount - left.routinesCount ||
              left.name.localeCompare(right.name, 'es', {
                sensitivity: 'base',
              }) ||
              left.exerciseId - right.exerciseId,
          )
          .map((exercise, index) => [exercise.exerciseId, index + 1] as const)
      : [],
  )

  const activeSortField: SortableField = localSort?.field ?? sortBy
  const activeSortOrder = localSort?.order ?? sortOrder
  const sortedExercises = report
    ? localSort
      ? [...report.exercises].sort((left, right) => {
          const comparison =
            localSort.field === 'rank'
              ? (rankById.get(left.exerciseId) ?? 0) -
                (rankById.get(right.exerciseId) ?? 0)
              : left.muscleGroups
                  .map((group) => group.name)
                  .join(', ')
                  .localeCompare(
                    right.muscleGroups
                      .map((group) => group.name)
                      .join(', '),
                    'es',
                  )
          return localSort.order === 'asc' ? comparison : -comparison
        })
      : report.exercises
    : []

  const handleExport = async () => {
    if (activeProgramId === undefined) return

    setExporting(true)
    setExportError(null)

    try {
      const pdf = await downloadPopularExercisesReportPdf.execute({
        programId: activeProgramId,
        limit: TOP_LIMIT,
        sortBy,
        sortOrder,
      })
      downloadBlob(pdf.content, pdf.fileName)
    } catch (error) {
      setExportError(
        error instanceof Error && error.message ? error.message : EXPORT_ERROR,
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="@container space-y-6">
      <SectionCard>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="w-full max-w-xs text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Programa</span>
            {programScopeMessage && (
              <p className="mb-2 text-xs font-normal text-[#91a29f]">
                {programScopeMessage}
              </p>
            )}
            <CustomSelect
              value={activeProgramId !== undefined ? String(activeProgramId) : ''}
              options={programs.map((program) => ({
                value: String(program.id),
                label: program.name,
              }))}
              placeholder="Elige un programa"
              ariaLabel="Programa del reporte de ejercicios populares"
              onChange={handleProgramChange}
            />
          </div>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || activeProgramId === undefined}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cde0dd] bg-[#eaf5f3] px-4 py-2.5 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FileDown size={15} aria-hidden="true" />
            <span>{exporting ? 'Exportando…' : 'Exportar a PDF'}</span>
          </button>
        </div>
      </SectionCard>

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {exportError}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}

      {isInitialLoading && (
        <SectionCard>
          <p className="py-4 text-sm text-[#718783]">
            Cargando reporte de ejercicios populares…
          </p>
        </SectionCard>
      )}

      {!isInitialLoading && report && report.exercises.length === 0 && (
        <SectionCard>
          <p className="py-8 text-center text-sm text-[#91a29f]">
            No hay ejercicios en rutinas aprobadas de este programa.
          </p>
        </SectionCard>
      )}

      {!isInitialLoading && report && report.exercises.length > 0 && (
        <>
          <section
            aria-label="Resumen de ejercicios populares"
            className="grid gap-4 @md:grid-cols-2"
          >
            <article
              aria-label={`Rutinas aprobadas: ${report.summary.totalFinalRoutines}`}
              className="rounded-2xl border border-[#e3ecea] bg-white p-5"
            >
              <h3 className="text-xs font-semibold text-[#78908d]">
                Rutinas aprobadas
              </h3>
              <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                {report.summary.totalFinalRoutines}
              </p>
            </article>
            <article
              aria-label={`Ejercicios distintos: ${report.summary.distinctExercises}`}
              className="rounded-2xl border border-[#e3ecea] bg-white p-5"
            >
              <h3 className="text-xs font-semibold text-[#78908d]">
                Ejercicios distintos
              </h3>
              <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                {report.summary.distinctExercises}
              </p>
            </article>
          </section>

          <div className="grid gap-6 @5xl:grid-cols-3">
            <PopularExercisesCharts report={report} />
            <PopularMuscleGroupsChart report={report} />
            <PopularExercisesCoverageChart report={report} />
          </div>

          <SectionCard>
                <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
                  <hgroup>
                    <h3 className="font-bold text-[#214c48]">
                      Ejercicios más usados
                    </h3>
                    <p className="mt-1 text-xs text-[#91a29f]">
                      {report.program.name} · Haz clic en los encabezados para
                      ordenar los resultados
                    </p>
                  </hgroup>
                  {isRefreshing && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 text-xs text-[#78908d]"
                    >
                      <Loader2
                        size={13}
                        aria-hidden="true"
                        className="animate-spin"
                      />
                      Actualizando resultados…
                    </span>
                  )}
                </header>

                <ScrollArea
                  className="overflow-x-auto"
                  role="region"
                  aria-label="Top 10 de ejercicios populares"
                  aria-busy={isRefreshing}
                  tabIndex={0}
                >
                  <table className="w-full min-w-180 text-left text-sm">
                    <caption className="sr-only">
                      Ejercicios más usados en rutinas aprobadas del programa
                    </caption>
                    <thead>
                      <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                        {COLUMNS.map((column) => (
                          <th
                            key={column.label}
                            scope="col"
                            aria-sort={
                              activeSortField === column.field
                                ? activeSortOrder === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : undefined
                            }
                            className="px-3 py-2.5 font-bold"
                          >
                            <button
                              type="button"
                              onClick={() => handleSort(column.field)}
                              className="inline-flex min-h-6 items-center gap-1.5 uppercase hover:text-[#004c4c]"
                            >
                              <span>{column.label}</span>
                              <SortIcon
                                active={activeSortField === column.field}
                                direction={activeSortOrder}
                              />
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedExercises.map((exercise) => (
                        <tr
                          key={exercise.exerciseId}
                          className="border-b border-[#f0f4f3] last:border-0"
                        >
                          <td className="px-3 py-2.5 font-semibold text-[#315652]">
                            {rankById.get(exercise.exerciseId)}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-[#315652]">
                            {exercise.name}
                          </td>
                          <td className="px-3 py-2.5 text-[#718783]">
                            {exercise.muscleGroups
                              .map((group) => group.name)
                              .join(', ') || '—'}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex rounded-full bg-[#eaf5f3] px-2.5 py-1 text-xs font-semibold text-[#00645d]">
                              {exercise.intensity}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-[#718783]">
                            {exercise.routinesCount}
                          </td>
                          <td className="px-3 py-2.5 text-[#718783]">
                            {exercise.usagePercentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>

                <p className="mt-3 text-xs text-[#91a29f]">
                  {report.exercises.length}{' '}
                  {report.exercises.length === 1
                    ? 'ejercicio mostrado'
                    : 'ejercicios mostrados'}
                </p>
          </SectionCard>
        </>
      )}

    </div>
  )
}

export default PopularExercisesReport
