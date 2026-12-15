import { useMemo, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'

import type { AssignRoutineInput } from '../../../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  RoutineAssignmentRequest,
} from '../../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import { formatDate } from '../../../utils/formatDate'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import ScrollArea from '../../common/ScrollArea'
import SectionCard from '../../common/SectionCard'
import RoutineRequestDialog from './RoutineRequestDialog'
import type { RoutineRequestRow } from './routineRequestRow'

/**
 * Lista las solicitudes de una rutina concreta y permite aprobarlas
 * asignándolas o rechazarlas. La rutina se resuelve con el listado para poder
 * mostrar su estructura.
 */
function RoutineRequestsSection({
  requests,
  enrollments,
  programs,
  routines,
  onAssign,
  onReject,
}: {
  requests: RoutineAssignmentRequest[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  onAssign: (input: AssignRoutineInput) => Promise<void>
  onReject: (requestId: number) => Promise<void>
}) {
  const [selected, setSelected] = useState<RoutineRequestRow | null>(null)
  const { selected: selectedStructure, open, close } = useRoutineStructure()

  const rows = useMemo<RoutineRequestRow[]>(
    () =>
      requests.map((request) => {
        const routine = routines.find((item) => item.id === request.routineId) ?? null
        const clientEnrollments = enrollments.filter(
          (enrollment) => enrollment.clientId === request.clientId,
        )
        const enrollment =
          clientEnrollments.find((item) => routine?.programNames.includes(item.programName)) ??
          clientEnrollments[0]
        const program =
          (enrollment && programs.find((item) => item.id === enrollment.programId)) ??
          (routine && programs.find((item) => routine.programNames.includes(item.name))) ??
          null

        return {
          ...request,
          programId: enrollment?.programId ?? program?.id ?? 0,
          programName: enrollment?.programName ?? program?.name ?? '—',
          locationName: enrollment?.locationName ?? '—',
          routine,
        }
      }),
    [requests, enrollments, programs, routines],
  )

  const openRequest = (row: RoutineRequestRow) => {
    setSelected(row)

    if (row.routine) void open(row.routine)
    else close()
  }

  const closeRequest = () => {
    setSelected(null)
    close()
  }

  return (
    <SectionCard>
      <div className="mb-5">
        <h2 className="font-bold text-[#214c48]">Solicitudes de rutina</h2>
        <p className="mt-1 text-xs text-[#91a29f]">
          {rows.length} {rows.length === 1 ? 'solicitud pendiente' : 'solicitudes pendientes'}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No hay solicitudes de rutina pendientes en tus programas.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto">
          <table className="w-full min-w-176 text-left text-sm">
            <thead>
              <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                <th className="px-3 py-3 font-bold">Cliente</th>
                <th className="px-3 py-3 font-bold">Sede</th>
                <th className="px-3 py-3 font-bold">Programa</th>
                <th className="px-3 py-3 font-bold">Fecha</th>
                <th className="px-3 py-3 font-bold">Rutina</th>
                <th className="px-3 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-[#f0f4f3] last:border-0">
                  <td className="px-3 py-4 font-semibold text-[#315652]">{row.clientName}</td>
                  <td className="px-3 py-4 text-[#718783]">{row.locationName}</td>
                  <td className="px-3 py-4 text-[#718783]">{row.programName}</td>
                  <td className="px-3 py-4 text-[#91a29f]">{formatDate(row.date)}</td>
                  <td className="px-3 py-4 text-[#718783]">{row.routineName}</td>
                  <td className="px-3 py-4">
                    <button
                      type="button"
                      aria-label={`Aprobar solicitud de ${row.clientName}`}
                      onClick={() => openRequest(row)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <ClipboardCheck size={15} />
                      Aprobar solicitud
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {selected && (
        <RoutineRequestDialog
          request={selected}
          structure={selectedStructure?.structure ?? null}
          isLoading={
            Boolean(selected.routine) &&
            !selectedStructure?.error &&
            !selectedStructure?.structure
          }
          error={selectedStructure?.error ?? !selected.routine}
          onAssign={onAssign}
          onReject={onReject}
          onClose={closeRequest}
        />
      )}
    </SectionCard>
  )
}

export default RoutineRequestsSection
