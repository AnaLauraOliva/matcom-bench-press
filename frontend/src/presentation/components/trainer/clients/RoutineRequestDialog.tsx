import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'

import type { AssignRoutineInput } from '../../../../application/ports/RoutineAssignmentRepository'
import type { RoutineStructure } from '../../../../domain/entities/Routine'
import { formatDate } from '../../../utils/formatDate'

import RoutineStructurePanel from '../routines/RoutineStructurePanel'
import type { RoutineRequestRow } from './routineRequestRow'

/**
 * Diálogo de una solicitud de rutina: muestra la estructura solicitada y
 * permite asignarla o rechazarla. El `<dialog>` nativo aporta foco contenido,
 * capa superior y cierre con Escape.
 */
function RoutineRequestDialog({
  request,
  structure,
  isLoading,
  error,
  onAssign,
  onReject,
  onClose,
}: {
  request: RoutineRequestRow
  structure: RoutineStructure | null
  isLoading: boolean
  error: boolean
  onAssign: (input: AssignRoutineInput) => Promise<void>
  onReject: (requestId: number) => Promise<void>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [action, setAction] = useState<'assign' | 'reject' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  const run = async (kind: 'assign' | 'reject') => {
    setAction(kind)
    setActionError(null)

    try {
      if (kind === 'assign') {
        await onAssign({
          clientId: request.clientId,
          routineId: request.routineId,
          programId: request.programId,
        })
      } else {
        await onReject(request.id)
      }
      close()
    } catch {
      setActionError(
        kind === 'assign'
          ? 'No se pudo asignar la rutina. Inténtalo de nuevo.'
          : 'No se pudo rechazar la solicitud. Inténtalo de nuevo.',
      )
      setAction(null)
    }
  }

  const canAssign =
    request.routine !== null && request.routine.validationStatus === 'Aprobada'

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Solicitud de rutina de ${request.clientName}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="scroll-area m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#214c48]">Solicitud de rutina</h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {request.clientName} · {request.programName} · {formatDate(request.date)}
          </p>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Cerrar solicitud de rutina"
          className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
        >
          <X size={20} />
        </button>
      </div>

      {actionError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {actionError}
        </p>
      )}

      <RoutineStructurePanel
        routineName={request.routineName}
        structure={structure}
        isLoading={isLoading}
        error={error}
        onClose={close}
      />

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => run('reject')}
          disabled={action !== null}
          className="rounded-lg border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {action === 'reject' ? 'Rechazando…' : 'Rechazar'}
        </button>
        <button
          type="button"
          onClick={() => run('assign')}
          disabled={action !== null || !canAssign}
          title={canAssign ? undefined : 'La rutina solicitada no está disponible para asignar'}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#004c4c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Check size={15} />
          {action === 'assign' ? 'Asignando…' : 'Asignar'}
        </button>
      </div>
    </dialog>
  )
}

export default RoutineRequestDialog
