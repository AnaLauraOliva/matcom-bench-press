import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, BookOpen } from 'lucide-react'

import type {
  ClientProgram,
  GymProgram,
} from '../../../domain/entities/ClientProfile'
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
}

/** Estrategias de ordenamiento por columna (patrón Strategy + OCP). */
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
  gymPrograms: GymProgram[]
  enrolledPrograms: ClientProgram[]
}

/**
 * Catálogo de programas del gimnasio para el cliente (`GET /api/programs`).
 * Permite filtrar entre todos, los inscritos/asignados y los disponibles,
 * buscar, ordenar cualquier columna y exportar a PDF.
 */
function ClientProgramsSection({
  gymPrograms,
  enrolledPrograms,
}: ClientProgramsSectionProps) {
  const [scope, setScope] = useState<ProgramScopeFilter>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<ProgramSortColumn>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [selectedProgram, setSelectedProgram] = useState<GymProgram | null>(
    null,
  )

  const enrollmentByProgramId = useMemo(
    () =>
      new Map(enrolledPrograms.map((item) => [item.programId, item] as const)),
    [enrolledPrograms],
  )

  const visibleRows = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase()

    const rows: ProgramRow[] = gymPrograms
      .map((program) => ({
        program,
        enrollment: enrollmentByProgramId.get(program.programId) ?? null,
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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar programas">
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

      {visibleRows.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No hay programas que coincidan con el filtro seleccionado.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto">
          <table className="w-full min-w-200 text-left text-sm">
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
                <th className="px-3 py-3 font-bold print:hidden">Descripción</th>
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
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(({ program, enrollment }) => (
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
                    <p className="max-w-xs line-clamp-2" title={program.objective}>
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
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {selectedProgram && (
        <DescriptionDialog
          title={selectedProgram.name}
          subtitle="Descripción del programa"
          description={selectedProgram.description}
          onClose={() => setSelectedProgram(null)}
        />
      )}
    </SectionCard>
  )
}

export default ClientProgramsSection