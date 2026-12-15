import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Send,
  XCircle,
} from 'lucide-react'

import type {
  ClientProgram,
  GymProgram,
  ProgramEnrollmentRequest,
} from '../../../domain/entities/ClientProfile'
import { formatDate } from '../../utils/formatDate'
import ConfirmDialog from '../common/ConfirmDialog'
import DescriptionDialog from '../common/DescriptionDialog'
import ExportPdfButton from '../common/ExportPdfButton'
import ScrollArea from '../common/ScrollArea'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'

type ProgramScopeFilter = 'all' | 'enrolled' | 'available'
type ProgramSortColumn =
  | 'name'
  | 'active'
  | 'routineCount'
  | 'enrolledClientsCount'
  | 'enrollmentState'
type SortDirection = 'asc' | 'desc'

type ProgramRow = {
  program: GymProgram
  enrollment: ClientProgram | null
  pendingRequest: ProgramEnrollmentRequest | null
}

const PROGRAM_SORT_STRATEGIES: Record<
  ProgramSortColumn,
  (a: ProgramRow, b: ProgramRow) => number
> = {
  name: (a, b) => a.program.name.localeCompare(b.program.name),
  active: (a, b) => Number(a.program.active) - Number(b.program.active),
  routineCount: (a, b) => a.program.routineCount - b.program.routineCount,
  enrolledClientsCount: (a, b) =>
    a.program.enrolledClientsCount - b.program.enrolledClientsCount,
  enrollmentState: (a, b) =>
    (a.enrollment?.state ?? 'zzz').localeCompare(b.enrollment?.state ?? 'zzz'),
}

type ClientProgramsSectionProps = {
  gymPrograms?: GymProgram[]
  enrolledPrograms: ClientProgram[]
  enrollmentRequests?: ProgramEnrollmentRequest[]
  isSubmittingRequest?: boolean
  onRequestProgramChange?: (
    programId: number,
    action: 'enroll' | 'reactivate' | 'drop',
  ) => Promise<ProgramEnrollmentRequest>
  onCancelEnrollmentRequest?: (requestId: number) => Promise<void>
}

/**
 * Catálogo de programas del gimnasio para el cliente (`GET /api/programs`).
 * Permite filtrar entre todos, los inscritos y los disponibles, ordenar columnas,
 * solicitar inscripción/baja/reasignación y cancelar solicitudes pendientes.
 */
function ClientProgramsSection({
  gymPrograms = [],
  enrolledPrograms,
  enrollmentRequests = [],
  isSubmittingRequest = false,
  onRequestProgramChange = async () => {
    throw new Error('Acción de programa no implementada.')
  },
  onCancelEnrollmentRequest = async () => {
    // No-op por defecto.
  },
}: ClientProgramsSectionProps) {
  const [scope, setScope] = useState<ProgramScopeFilter>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<ProgramSortColumn>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [selectedProgram, setSelectedProgram] = useState<GymProgram | null>(
    null,
  )
  const [cancelTarget, setCancelTarget] =
    useState<ProgramEnrollmentRequest | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const enrollmentByProgramId = useMemo(
    () =>
      new Map(enrolledPrograms.map((item) => [item.programId, item] as const)),
    [enrolledPrograms],
  )

  const pendingByProgramId = useMemo(
    () =>
      new Map(enrollmentRequests.map((item) => [item.programId, item] as const)),
    [enrollmentRequests],
  )

  const visibleRows = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase()

    const rows: ProgramRow[] = gymPrograms
      .map((program) => ({
        program,
        enrollment: enrollmentByProgramId.get(program.programId) ?? null,
        pendingRequest: pendingByProgramId.get(program.programId) ?? null,
      }))
      .filter(({ program, enrollment }) => {
        if (scope === 'enrolled' && !enrollment) return false
        if (scope === 'available' && enrollment) return false
        if (!normalizedSearch) return true

        return `${program.name} ${program.objective} ${program.description}`
          .toLocaleLowerCase()
          .includes(normalizedSearch)
      })

    const comparator = PROGRAM_SORT_STRATEGIES[sortColumn]
    const factor = sortDirection === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => comparator(a, b) * factor)
  }, [
    enrollmentByProgramId,
    gymPrograms,
    pendingByProgramId,
    scope,
    searchTerm,
    sortColumn,
    sortDirection,
  ])

  const handleSort = (column: ProgramSortColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  const handleProgramAction = async (
    programName: string,
    programId: number,
    action: 'enroll' | 'reactivate' | 'drop',
  ) => {
    setActionError(null)
    setActionSuccess(null)
    try {
      await onRequestProgramChange(programId, action)
      const label =
        action === 'enroll'
          ? 'inscripción'
          : action === 'reactivate'
            ? 'reasignación'
            : 'baja'
      setActionSuccess(
        `Solicitud de ${label} enviada para «${programName}».`,
      )
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar la solicitud.',
      )
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setActionError(null)
    setActionSuccess(null)
    try {
      await onCancelEnrollmentRequest(cancelTarget.id)
      setActionSuccess(
        `Solicitud para «${cancelTarget.programName}» cancelada.`,
      )
      setCancelTarget(null)
    } catch (error) {
      setCancelTarget(null)
      setActionError(
        error instanceof Error
          ? error.message
          : 'No se pudo cancelar la solicitud.',
      )
    }
  }

  const renderSortIcon = (column: ProgramSortColumn) => {
    if (sortColumn !== column) {
      return <ArrowUpDown size={13} className="text-[#9bb2ae]" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} className="text-[#00645d]" />
    ) : (
      <ArrowDown size={13} className="text-[#00645d]" />
    )
  }

  return (
    <div className="space-y-6">
      <SectionCard>
        <div className="mb-4 hidden border-b border-[#dce8e7] pb-3 print:block">
          <h2 className="text-lg font-extrabold text-[#004c4c]">
            MatCom Bench Press · Programas de entrenamiento
          </h2>
          <p className="mt-1 text-xs text-[#52716d]">
            {visibleRows.length} programas mostrados
          </p>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-[#214c48]">
              Programas de entrenamiento del gimnasio
            </h2>
            <p className="mt-1 text-xs text-[#91a29f]">
              {visibleRows.length}{' '}
              {visibleRows.length === 1
                ? 'programa encontrado'
                : 'programas encontrados'}
            </p>
          </div>

          <ExportPdfButton documentTitle="MatCom-Programas" />
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center print:hidden">
          <SearchField
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por nombre u objetivo"
            ariaLabel="Buscar programas de entrenamiento"
          />

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar programas"
          >
            {(
              [
                ['all', 'Todos'],
                ['enrolled', 'Mis inscritos'],
                ['available', 'No inscritos'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  scope === value
                    ? 'border-[#00a699] bg-[#eaf5f3] text-[#00645d]'
                    : 'border-[#dce8e7] text-[#607976] hover:bg-[#f7faf9]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {actionError && (
          <p
            role="alert"
            className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {actionError}
          </p>
        )}

        {actionSuccess && (
          <p
            role="status"
            className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700"
          >
            <CheckCircle2 size={15} className="shrink-0" />
            {actionSuccess}
          </p>
        )}

        {visibleRows.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#91a29f]">
            No hay programas que coincidan con el filtro seleccionado.
          </p>
        ) : (
          <ScrollArea className="overflow-x-auto">
            <table className="w-full min-w-220 text-left text-sm">
              <thead>
                <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                  <th className="px-3 py-3 font-bold">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                    >
                      <span>Programa</span>
                      {renderSortIcon('name')}
                    </button>
                  </th>
                  <th className="px-3 py-3 font-bold print:hidden">
                    Descripción
                  </th>
                  <th className="px-3 py-3 font-bold">Objetivo</th>
                  <th className="px-3 py-3 font-bold">
                    <button
                      type="button"
                      onClick={() => handleSort('active')}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                    >
                      <span>Estado</span>
                      {renderSortIcon('active')}
                    </button>
                  </th>
                  <th className="px-3 py-3 font-bold">
                    <button
                      type="button"
                      onClick={() => handleSort('routineCount')}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                    >
                      <span>Rutinas</span>
                      {renderSortIcon('routineCount')}
                    </button>
                  </th>
                  <th className="px-3 py-3 font-bold">
                    <button
                      type="button"
                      onClick={() => handleSort('enrolledClientsCount')}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                    >
                      <span>Inscritos</span>
                      {renderSortIcon('enrolledClientsCount')}
                    </button>
                  </th>
                  <th className="px-3 py-3 font-bold">
                    <button
                      type="button"
                      onClick={() => handleSort('enrollmentState')}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                    >
                      <span>Tu inscripción</span>
                      {renderSortIcon('enrollmentState')}
                    </button>
                  </th>
                  <th className="px-3 py-3 font-bold print:hidden">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map(({ program, enrollment, pendingRequest }) => (
                  <tr
                    key={program.programId}
                    className="border-b border-[#f0f4f3] last:border-0"
                  >
                    <td className="px-3 py-4 font-semibold text-[#315652]">
                      {program.name}
                    </td>
                    <td className="px-3 py-4 print:hidden">
                      {program.description ? (
                        <button
                          type="button"
                          onClick={() => setSelectedProgram(program)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                        >
                          <BookOpen size={15} />
                          Leer descripción
                        </button>
                      ) : (
                        <span className="text-[#718783]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-[#718783]">
                      <p
                        className="max-w-xs line-clamp-2"
                        title={program.objective}
                      >
                        {program.objective || '—'}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          program.active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {program.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[#718783]">
                      {program.routineCount}
                    </td>
                    <td className="px-3 py-4 text-[#718783]">
                      {program.enrolledClientsCount}
                    </td>
                    <td className="px-3 py-4">
                      {enrollment ? (
                        <span className="inline-flex rounded-full bg-[#e8f4f2] px-2.5 py-1 text-xs font-semibold text-[#00645d]">
                          {enrollment.state}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                          No inscrito
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4 print:hidden">
                      {pendingRequest ? (
                        <button
                          type="button"
                          disabled={isSubmittingRequest}
                          onClick={() => setCancelTarget(pendingRequest)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-rose-700 disabled:opacity-50"
                        >
                          <XCircle size={14} /> Cancelar ({pendingRequest.type})
                        </button>
                      ) : !program.active ? (
                        <span className="text-xs text-[#91a29f]">
                          No disponible
                        </span>
                      ) : !enrollment ? (
                        <button
                          type="button"
                          disabled={isSubmittingRequest}
                          onClick={() =>
                            void handleProgramAction(
                              program.name,
                              program.programId,
                              'enroll',
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#008d82] hover:text-[#004c4c] disabled:opacity-50"
                        >
                          <Send size={14} /> Solicitar inscripción
                        </button>
                      ) : enrollment.state === 'Activo' ? (
                        <button
                          type="button"
                          disabled={isSubmittingRequest}
                          onClick={() =>
                            void handleProgramAction(
                              program.name,
                              program.programId,
                              'drop',
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                        >
                          Solicitar baja
                        </button>
                      ) : enrollment.state === 'Inactivo' ? (
                        <button
                          type="button"
                          disabled={isSubmittingRequest}
                          onClick={() =>
                            void handleProgramAction(
                              program.name,
                              program.programId,
                              'reactivate',
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#008d82] hover:text-[#004c4c] disabled:opacity-50"
                        >
                          Solicitar reincorporación
                        </button>
                      ) : (
                        <span className="text-xs text-[#718783]">
                          Completado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </SectionCard>

      {enrollmentRequests.length > 0 && (
        <SectionCard>
          <h3 className="font-bold text-[#214c48]">
            Solicitudes de inscripción pendientes
          </h3>
          <p className="mt-1 text-xs text-[#91a29f]">
            Pendientes de revisión por el administrador
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {enrollmentRequests.map((request) => (
              <article
                key={request.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4"
              >
                <div>
                  <p className="text-sm font-bold text-[#214c48]">
                    {request.programName}
                  </p>
                  <p className="mt-1 text-xs text-[#78908d]">
                    Tipo: {request.type} · {formatDate(request.date)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSubmittingRequest}
                  onClick={() => setCancelTarget(request)}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 print:hidden"
                >
                  Cancelar
                </button>
              </article>
            ))}
          </div>
        </SectionCard>
      )}

      {selectedProgram && (
        <DescriptionDialog
          title={selectedProgram.name}
          subtitle="Descripción del programa"
          description={selectedProgram.description}
          onClose={() => setSelectedProgram(null)}
        />
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Cancelar solicitud de programa"
          message={`¿Deseas cancelar tu solicitud de ${cancelTarget.type} para «${cancelTarget.programName}»?`}
          confirmLabel="Sí, cancelar solicitud"
          confirmTone="danger"
          onConfirm={() => void handleConfirmCancel()}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  )
}

export default ClientProgramsSection