import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Loader2,
} from 'lucide-react'

import { DownloadGeneratedRoutinesReportPdf } from '../../../application/use-cases/reports/DownloadGeneratedRoutinesReportPdf'
import { GetGeneratedRoutinesReport } from '../../../application/use-cases/reports/GetGeneratedRoutinesReport'
import type {
  GeneratedRoutinesReportPage,
  GeneratedRoutinesReportSortField,
  GeneratedRoutinesReportSortOrder,
} from '../../../domain/entities/GeneratedRoutinesReport'
import { createGeneratedRoutinesReportRepository } from '../../../infrastructure/repositories/reports/generatedRoutinesReportRepositoryFactory'
import { downloadBlob } from '../../utils/downloadFile'
import { formatDate } from '../../utils/formatDate'
import { formatGenerationParameters } from '../../utils/formatGenerationParameters'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import MonthlyReportChart from './MonthlyReportChart'

const reportRepository = createGeneratedRoutinesReportRepository()
const getGeneratedRoutinesReport = new GetGeneratedRoutinesReport(reportRepository)
const downloadGeneratedRoutinesReportPdf = new DownloadGeneratedRoutinesReportPdf(
  reportRepository,
)

const PAGE_SIZE = 20
const LOAD_ERROR = 'No se pudo cargar el reporte de rutinas generadas.'
const EXPORT_ERROR = 'No se pudo exportar el reporte a PDF.'

const COLUMNS: ReadonlyArray<{
  field: GeneratedRoutinesReportSortField
  label: string
}> = [
  { field: 'routineName', label: 'Rutina' },
  { field: 'creatorName', label: 'Creador' },
  { field: 'date', label: 'Fecha' },
  { field: 'exercisesNumber', label: 'Ejercicios' },
  { field: 'strength', label: 'Fuerza' },
  { field: 'cardio', label: 'Cardio' },
  { field: 'flexibility', label: 'Flexibilidad' },
]

/** Opción de programa que acepta el reporte, independiente del rol que lo muestra. */
export type ReportProgramOption = {
  id: number
  name: string
}

type GeneratedRoutinesReportProps = {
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
  direction: GeneratedRoutinesReportSortOrder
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
 * Reporte reutilizable de rutinas generadas automáticamente por programa.
 *
 * El componente no conoce roles: quien lo monta decide qué programas ofrece.
 * Consulta, ordena y pagina contra el backend, y descarga el PDF que el backend
 * genera con el mismo programa y orden.
 */
function GeneratedRoutinesReport({
  programs,
  programScopeMessage,
}: GeneratedRoutinesReportProps) {
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>()
  const [sortBy, setSortBy] = useState<GeneratedRoutinesReportSortField>('date')
  const [sortOrder, setSortOrder] =
    useState<GeneratedRoutinesReportSortOrder>('desc')
  const [page, setPage] = useState(1)
  const [loaded, setLoaded] = useState<{
    key: string
    scopeKey: string
    report: GeneratedRoutinesReportPage | null
    error: string | null
  } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const activeProgramId =
    selectedProgramId !== undefined &&
    programs.some((program) => program.id === selectedProgramId)
      ? selectedProgramId
      : programs[0]?.id

  // La clave identifica la consulta cargada; si cambia dentro del mismo
  // programa se conserva el reporte visible mientras llega la respuesta.
  const scopeKey =
    activeProgramId === undefined ? null : String(activeProgramId)
  const queryKey = [scopeKey ?? 'none', sortBy, sortOrder, page].join('|')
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

    getGeneratedRoutinesReport
      .execute({
        programId: activeProgramId,
        sortBy,
        sortOrder,
        page,
        limit: PAGE_SIZE,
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
  }, [activeProgramId, sortBy, sortOrder, page, queryKey])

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
    setSortBy('date')
    setSortOrder('desc')
    setPage(1)
  }

  const handleSort = (field: GeneratedRoutinesReportSortField) => {
    if (sortBy === field) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortOrder(field === 'date' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const handleExport = async () => {
    if (activeProgramId === undefined) return

    setExporting(true)
    setExportError(null)

    try {
      const pdf = await downloadGeneratedRoutinesReportPdf.execute({
        programId: activeProgramId,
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
    <div className="space-y-6">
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
              ariaLabel="Programa del reporte de rutinas generadas"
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
            Cargando reporte de rutinas generadas…
          </p>
        </SectionCard>
      )}

      {!isInitialLoading && report && report.routines.length === 0 && (
        <SectionCard>
          <p className="py-8 text-center text-sm text-[#91a29f]">
            No hay rutinas generadas automáticamente para este programa.
          </p>
        </SectionCard>
      )}

      {!isInitialLoading && report && report.routines.length > 0 && (
        <>
          <section
            aria-label="Resumen de rutinas generadas"
            className="grid gap-4 sm:grid-cols-3"
          >
            <article
              aria-label={`Total de rutinas generadas: ${report.summary.total}`}
              className="rounded-2xl border border-[#e3ecea] bg-white p-5"
            >
              <p className="text-xs font-semibold text-[#78908d]">
                Total de rutinas generadas
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                {report.summary.total}
              </p>
            </article>
          </section>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_25rem] xl:items-start">
            <div className="min-w-0">
              <SectionCard>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-[#214c48]">Rutinas generadas</h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  {report.program.name} · Haz clic en los encabezados para
                  ordenar los resultados
                </p>
              </div>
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
            </div>

          <ScrollArea className="overflow-x-auto" aria-busy={isRefreshing}>
            <table className="w-full min-w-160 text-left text-sm">
              <caption className="sr-only">
                Rutinas generadas automáticamente
              </caption>
              <thead>
                <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                  {COLUMNS.map((column) => (
                    <th
                      key={column.field}
                      scope="col"
                      aria-sort={
                        sortBy === column.field
                          ? sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                      className="px-3 py-3 font-bold"
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(column.field)}
                        className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                      >
                        <span>{column.label}</span>
                        <SortIcon
                          active={sortBy === column.field}
                          direction={sortOrder}
                        />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.routines.map((routine) => {
                  const percentages = formatGenerationParameters(
                    routine.parameters,
                  )

                  return (
                    <tr
                      key={routine.routineId}
                      className="border-b border-[#f0f4f3] last:border-0"
                    >
                      <td className="px-3 py-3.5 font-semibold text-[#315652]">
                        {routine.routineName}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {routine.creatorName}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {formatDate(routine.date)}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {routine.parameters.exercisesNumber}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {percentages.strength}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {percentages.cardio}
                      </td>
                      <td className="px-3 py-3.5 text-[#718783]">
                        {percentages.flexibility}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#91a29f]">
              {report.total}{' '}
              {report.total === 1 ? 'rutina generada' : 'rutinas generadas'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={report.page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dce8e7] px-3 py-1.5 text-xs font-semibold text-[#315652] transition hover:bg-[#f1f7f6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                <span>Página anterior</span>
              </button>
              <span className="text-xs font-semibold text-[#315652]">
                Página {report.page} de {report.totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(report.totalPages, current + 1))
                }
                disabled={report.page >= report.totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dce8e7] px-3 py-1.5 text-xs font-semibold text-[#315652] transition hover:bg-[#f1f7f6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Página siguiente</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
            </div>
              </SectionCard>
            </div>

            <div className="min-w-0">
              <MonthlyReportChart
                title="Evolución mensual de rutinas generadas"
                description="Rutinas generadas automáticamente por mes"
                months={report.summary.byMonth.map((month) => ({
                  month: month.month,
                  values: {
                    routines: Object.values(month.creatorsSummary).reduce(
                      (sum, count) => sum + count,
                      0,
                    ),
                  },
                }))}
                series={[
                  {
                    key: 'routines',
                    label: 'Rutinas generadas',
                    color: '#00a699',
                  },
                ]}
                tableCaption="Rutinas generadas por mes"
                variant="line"
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default GeneratedRoutinesReport
