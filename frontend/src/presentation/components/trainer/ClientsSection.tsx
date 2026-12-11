import { useMemo, useState } from 'react'
import { UserPlus } from 'lucide-react'

import type { AssignRoutineInput } from '../../../application/ports/RoutineAssignmentRepository'
import {
  assignmentMatchesSearch,
  type ClientProgramEnrollment,
  type PendingClientAssignment,
} from '../../../domain/entities/ClientAssignment'
import {
  approvedRoutinesForProgram,
  type RoutineSummary,
} from '../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'
import { formatDate } from '../../utils/formatDate'

import SearchField from '../common/SearchField'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import AssignRoutineDialog from './AssignRoutineDialog'
import EnrolledClientsSection from './EnrolledClientsSection'

/**
 * Agrupa la gestión de clientes: la espera de rutina, con la asignación de
 * rutinas aprobadas, y el listado de inscritos por programa.
 */
function ClientsSection({
  assignments,
  enrollments,
  programs,
  routines,
  onAssign,
}: {
  assignments: PendingClientAssignment[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  onAssign: (input: AssignRoutineInput) => Promise<void>
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selected, setSelected] = useState<PendingClientAssignment | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const manageableAssignments = useMemo(() => {
    const programIds = programs
      .filter((program) => program.permissions.canGenerate)
      .map((program) => program.id)

    return assignments.filter((assignment) => programIds.includes(assignment.programId))
  }, [assignments, programs])

  const visibleAssignments = useMemo(
    () =>
      manageableAssignments.filter((assignment) =>
        assignmentMatchesSearch(assignment, searchTerm),
      ),
    [manageableAssignments, searchTerm],
  )

  const assignSelected = async (input: AssignRoutineInput) => {
    if (!selected) return

    await onAssign(input)

    const routineName =
      routines.find((routine) => routine.id === input.routineId)?.name ?? 'la rutina'
    setNotice(`La rutina «${routineName}» fue asignada a «${selected.clientName}».`)
  }

  return (
    <div className="space-y-6">
      <SectionCard>
        <div className="mb-5">
          <h2 className="font-bold text-[#214c48]">Clientes en espera de rutina</h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {visibleAssignments.length}{' '}
            {visibleAssignments.length === 1
              ? 'cliente esperando rutina'
              : 'clientes esperando rutina'}
          </p>
        </div>

        <div className="mb-5">
          <SearchField
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por cliente, sede o programa"
            ariaLabel="Buscar clientes en espera de rutina por cliente, sede o programa"
          />
        </div>

        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
          >
            {notice}
          </p>
        )}

        {manageableAssignments.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#91a29f]">
            No hay clientes esperando una rutina en tus programas.
          </p>
        ) : visibleAssignments.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#91a29f]">
            No hay clientes que coincidan con la búsqueda.
          </p>
        ) : (
          <ScrollArea className="overflow-x-auto">
            <table className="w-full min-w-176 text-left text-sm">
              <thead>
                <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                  <th className="px-3 py-3 font-bold">Cliente</th>
                  <th className="px-3 py-3 font-bold">Sede</th>
                  <th className="px-3 py-3 font-bold">Programa</th>
                  <th className="px-3 py-3 font-bold">Inscripción</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {visibleAssignments.map((assignment) => {
                  const hasApprovedRoutines =
                    approvedRoutinesForProgram(routines, assignment.programName).length > 0

                  return (
                    <tr
                      key={`${assignment.clientId}-${assignment.programId}`}
                      className="border-b border-[#f0f4f3] last:border-0"
                    >
                      <td className="px-3 py-4 font-semibold text-[#315652]">
                        {assignment.clientName}
                      </td>
                      <td className="px-3 py-4 text-[#718783]">{assignment.locationName}</td>
                      <td className="px-3 py-4 text-[#718783]">{assignment.programName}</td>
                      <td className="px-3 py-4 text-[#91a29f]">
                        {formatDate(assignment.enrollmentDate)}
                      </td>
                      <td className="px-3 py-4">
                        <button
                          type="button"
                          disabled={!hasApprovedRoutines}
                          title={
                            hasApprovedRoutines
                              ? undefined
                              : 'Este programa no tiene rutinas aprobadas'
                          }
                          onClick={() => setSelected(assignment)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                        >
                          <UserPlus size={15} />
                          Asignar rutina
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>
        )}

        {selected && (
          <AssignRoutineDialog
            assignment={selected}
            routines={routines}
            onAssign={assignSelected}
            onClose={() => setSelected(null)}
          />
        )}
      </SectionCard>

      <EnrolledClientsSection
        enrollments={enrollments}
        programs={programs}
        routines={routines}
      />
    </div>
  )
}

export default ClientsSection
