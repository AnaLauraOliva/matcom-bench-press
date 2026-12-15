import { useEffect, useId, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileDown,
} from 'lucide-react'

import { DownloadValidatedRoutinesReportPdf } from '../../../application/use-cases/reports/DownloadValidatedRoutinesReportPdf'
import { GetValidatedRoutinesReport } from '../../../application/use-cases/reports/GetValidatedRoutinesReport'
import type {
  ValidatedRoutinesReportPage,
  ValidatedRoutinesReportSortField,
  ValidatedRoutinesReportSortOrder,
} from '../../../domain/entities/ValidatedRoutinesReport'
import { createValidatedRoutinesReportRepository } from '../../../infrastructure/repositories/reports/validatedRoutinesReportRepositoryFactory'
import { downloadBlob } from '../../utils/downloadFile'
import { formatDate } from '../../utils/formatDate'
import CustomSelect from '../common/CustomSelect'
import DescriptionDialog from '../common/DescriptionDialog'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'

const reportRepository = createValidatedRoutinesReportRepository()
const getValidatedRoutinesReport = new GetValidatedRoutinesReport(reportRepository)
const downloadValidatedRoutinesReportPdf = new DownloadValidatedRoutinesReportPdf(
  reportRepository,
)

const PAGE_SIZE = 20
const LOAD_ERROR = 'No se pudo cargar el reporte de validaciones.'
const EXPORT_ERROR = 'No se pudo exportar el reporte a PDF.'

type ReportColumn =
  | { field: ValidatedRoutinesReportSortField; label: string }
  | { field: null; label: string }

const COLUMNS: readonly ReportColumn[] = [
  { field: 'routineName', label: 'Rutina' },
  { field: null, label: 'Programas' },
  { field: 'state', label: 'Estado' },
  { field: 'date', label: 'Fecha de validación' },
  { field: 'observations', label: 'Observaciones' },
]

/** Opción de jefe de sala que acepta el reporte, independiente del rol que lo muestra. */
export type ReportValidatorOption = {
  id: number
  name: string
}

type ValidatedRoutinesReportProps =
  | {
      /** Jefe de sala consultando sus propias validaciones: sin selector. */
      mode: 'own'
      validator: ReportValidatorOption
      notice: string
    }
  | {
      /** Panel con selector de jefe de sala (ADMIN). */
      mode: 'select'
      validators: readonly ReportValidatorOption[]
    }

function SortIcon({
  active,
  direction,
}: {
  active: boolean
  direction: ValidatedRoutinesReportSortOrder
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
 * Reporte reutilizable de rutinas validadas por un jefe de sala.
 *
 * El componente no conoce roles: quien lo monta decide si consulta las
 * validaciones propias o si ofrece un selector con los jefes de sala. Consulta,
 * ordena y pagina contra el backend, y descarga el PDF que el backend genera
 * con el mismo revisor y orden.
 */
function ValidatedRoutinesReport(props: ValidatedRoutinesReportProps) {
  const captionId = useId()
  const [selectedValidatorId, setSelectedValidatorId] = useState<number>()
  const [sortBy, setSortBy] = useState<ValidatedRoutinesReportSortField>('date')
  const [sortOrder, setSortOrder] =
    useState<ValidatedRoutinesReportSortOrder>('desc')
  const [page, setPage] = useState(1)
  const [loaded, setLoaded] = useState<{
    key: string
    report: ValidatedRoutinesReportPage | null
    error: string | null
  } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [observationsRoutine, setObservationsRoutine] = useState<{
    name: string
    observations: string
  } | null>(null)

  const activeValidatorId =
    props.mode === 'own'
      ? props.validator.id
      : selectedValidatorId !== undefined &&
          props.validators.some((validator) => validator.id === selectedValidatorId)
        ? selectedValidatorId
        : props.validators[0]?.id

  const activeValidatorName =
    props.mode === 'own'
      ? props.validator.name
      : (props.validators.find(
          (validator) => validator.id === activeValidatorId,
        )?.name ?? '')

  // La clave identifica la consulta cargada; si cambia, se muestra carga hasta
  // recibir la respuesta vigente y se descarta cualquier respuesta obsoleta.
  const queryKey = [
    activeValidatorId ?? 'none',
    sortBy,
    sortOrder,
    page,
  ].join('|')
  const isLoading = activeValidatorId !== undefined && loaded?.key !== queryKey
  const report = isLoading ? null : (loaded?.report ?? null)
  const loadError = isLoading ? null : (loaded?.error ?? null)

  useEffect(() => {
    if (activeValidatorId === undefined) return

    let isMounted = true

    getValidatedRoutinesReport
      .execute({
        validatorId: activeValidatorId,
        sortBy,
        sortOrder,
        page,
        limit: PAGE_SIZE,
      })
      .then((loadedReport) => {
        if (isMounted) {
          setLoaded({ key: queryKey, report: loadedReport, error: null })
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoaded({ key: queryKey, report: null, error: LOAD_ERROR })
        }
      })

    return () => {
      isMounted = false
    }
  }, [activeValidatorId, sortBy, sortOrder, page, queryKey])

  if (props.mode === 'select' && props.validators.length === 0) {
    return (
      <SectionCard>
        <p className="py-8 text-center text-sm text-[#91a29f]">
          No hay jefes de sala disponibles para consultar este reporte.
        </p>
      </SectionCard>
    )
  }

  const handleValidatorChange = (value: string) => {
    setSelectedValidatorId(Number(value))
    setSortBy('date')
    setSortOrder('desc')
    setPage(1)
  }

  const handleSort = (field: ValidatedRoutinesReportSortField) => {
    if (sortBy === field) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortOrder(field === 'date' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const handleExport = async () => {
    if (activeValidatorId === undefined) return

    setExporting(true)
    setExportError(null)

    try {
      const pdf = await downloadValidatedRoutinesReportPdf.execute({
        validatorId: activeValidatorId,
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

  const ariaSortFor = (field: ValidatedRoutinesReportSortField | null) =>
    field !== null && sortBy === field
      ? sortOrder === 'asc'
        ? 'ascending'
        : 'descending'
      : undefined

  return (
    <div className="space-y-6">
      <SectionCard>
        <div
          className={`flex flex-col justify-between gap-4 sm:flex-row ${
            props.mode === 'select' ? 'sm:items-end' : 'sm:items-center'
          }`}
        >
          {props.mode === 'own' ? (
            <p className="text-sm text-[#52716d]">{props.notice}</p>
          ) : (
            <div className="w-full max-w-xs text-xs font-semibold text-[#52716d]">
              <span className="mb-2 block">Jefe de sala</span>
              <CustomSelect
                value={
                  activeValidatorId !== undefined ? String(activeValidatorId) : ''
                }
                options={props.validators.map((validator) => ({
                  value: String(validator.id),
                  label: validator.name,
                }))}
                placeholder="Elige un jefe de sala"
                ariaLabel="Jefe de sala del reporte de validaciones"
                onChange={handleValidatorChange}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || activeValidatorId === undefined}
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

      {isLoading && (
        <SectionCard>
          <p className="py-4 text-sm text-[#718783]">
            Cargando reporte de validaciones…
          </p>
        </SectionCard>
      )}

      {!isLoading && report && report.validations.length === 0 && (
        <SectionCard>
          <p className="py-8 text-center text-sm text-[#91a29f]">
            No hay rutinas validadas por este jefe de sala.
          </p>
        </SectionCard>
      )}

      {!isLoading && report && report.validations.length > 0 && (
        <SectionCard>
          <div className="mb-4">
            <h3 className="font-bold text-[#214c48]">Rutinas validadas</h3>
            <p className="mt-1 text-xs text-[#91a29f]">
              {[activeValidatorName, 'Haz clic en los encabezados para ordenar los resultados']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <ScrollArea
            className="overflow-x-auto"
            role="region"
            aria-labelledby={captionId}
            tabIndex={0}
          >
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption id={captionId} className="sr-only">
                Rutinas validadas por el jefe de sala
              </caption>
              <thead>
                <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                  {COLUMNS.map((column) => (
                    <th
                      key={column.label}
                      scope="col"
                      aria-sort={ariaSortFor(column.field)}
                      className="px-3 py-3 font-bold"
                    >
                      {column.field !== null ? (
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() => handleSort(column.field)}
                          className="inline-flex min-h-6 items-center gap-1.5 uppercase hover:text-[#004c4c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a699]"
                        >
                          <span>{column.label}</span>
                          <SortIcon
                            active={sortBy === column.field}
                            direction={sortOrder}
                          />
                        </button>
                      ) : (
                        <span>{column.label}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.validations.map((validation) => (
                  <tr
                    key={validation.validationId}
                    className="border-b border-[#f0f4f3] last:border-0"
                  >
                    <td className="px-3 py-3.5 font-semibold text-[#315652]">
                      {validation.routineName}
                    </td>
                    <td className="px-3 py-3.5 text-[#718783]">
                      {validation.programs.map((program) => program.name).join(', ') ||
                        '—'}
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          validation.state === 'Aprobada'
                            ? 'bg-[#eaf5f3] text-[#00645d]'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {validation.state}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[#718783]">
                      {formatDate(validation.validationDate)}
                    </td>
                    <td className="max-w-xs px-3 py-3.5">
                      <button
                        type="button"
                        aria-label={`Leer las observaciones de ${validation.routineName}`}
                        onClick={() =>
                          setObservationsRoutine({
                            name: validation.routineName,
                            observations:
                              validation.observations.trim() || 'Sin observaciones',
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                      >
                        <BookOpen size={15} aria-hidden="true" />
                        Leer observaciones
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#91a29f]">
              {report.total}{' '}
              {report.total === 1 ? 'validación' : 'validaciones'}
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
      )}

      {observationsRoutine && (
        <DescriptionDialog
          title={observationsRoutine.name}
          subtitle="Observaciones de la validación"
          description={observationsRoutine.observations}
          onClose={() => setObservationsRoutine(null)}
        />
      )}
    </div>
  )
}

export default ValidatedRoutinesReport
