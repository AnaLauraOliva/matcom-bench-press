import { useId, useState } from 'react'
import { Eye, UserPlus, X } from 'lucide-react'

import type { AssignRoutineInput } from '../../../../application/ports/RoutineAssignmentRepository'
import type { PendingClientAssignment } from '../../../../domain/entities/ClientAssignment'
import {
  approvedRoutinesForProgram,
  type RoutineSummary,
} from '../../../../domain/entities/Routine'
import { formatDate } from '../../../utils/formatDate'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import ScrollArea from '../../common/ScrollArea'
import RoutineStructurePanel from '../routines/RoutineStructurePanel'

/**
 * Modal para elegir, entre las rutinas aprobadas del programa, la que se
 * asigna a un cliente. Permite consultar la estructura antes de asignar.
 */
function AssignRoutineDialog({
  assignment,
  routines,
  onAssign,
  onClose,
}: {
  assignment: PendingClientAssignment
  routines: RoutineSummary[]
  onAssign: (input: AssignRoutineInput) => Promise<void>
  onClose: () => void
}) {
  const titleId = useId()
  const [assigningId, setAssigningId] = useState<number | null>(null)
  const [assignError, setAssignError] = useState<string | null>(null)
  const { selected: selectedStructure, open, close } = useRoutineStructure()

  const approvedRoutines = approvedRoutinesForProgram(routines, assignment.programName)

  const assign = async (routineId: number) => {
    setAssigningId(routineId)
    setAssignError(null)

    try {
      await onAssign({
        clientId: assignment.clientId,
        routineId,
        programId: assignment.programId,
      })
      onClose()
    } catch {
      setAssignError('No se pudo asignar la rutina. Inténtalo de nuevo.')
      setAssigningId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <ScrollArea
        as="section"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-[#214c48]">
              Asignar rutina
            </h3>
            <p className="mt-1 text-xs text-[#91a29f]">
              {assignment.clientName} · {assignment.programName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asignación de rutina"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        {assignError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {assignError}
          </p>
        )}

        {approvedRoutines.length === 0 ? (
          <p className="mt-6 rounded-xl bg-[#f8fbfa] p-4 text-sm text-[#52716d]">
            Este programa no tiene rutinas aprobadas para asignar.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {approvedRoutines.map((routine) => (
              <article
                key={routine.id}
                className="rounded-xl border border-[#e3ecea] px-4 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#315652]">{routine.name}</p>
                    <p className="mt-1 text-xs text-[#91a29f]">
                      {routine.creatorName} · {formatDate(routine.date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => open(routine)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <Eye size={15} />
                      Ver estructura
                    </button>
                    <button
                      type="button"
                      onClick={() => assign(routine.id)}
                      disabled={assigningId !== null}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#004c4c] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UserPlus size={15} />
                      {assigningId === routine.id ? 'Asignando…' : 'Asignar'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {selectedStructure && (
          <RoutineStructurePanel
            routineName={selectedStructure.routineName}
            structure={selectedStructure.structure}
            isLoading={selectedStructure.structure === null && !selectedStructure.error}
            error={selectedStructure.error}
            onClose={close}
          />
        )}
      </ScrollArea>
    </div>
  )
}

export default AssignRoutineDialog
