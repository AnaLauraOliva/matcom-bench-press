import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, X, XCircle } from 'lucide-react'

import type {
  RoutineStructure,
  RoutineValidationDecision,
  RoutineValidationInput,
} from '../../../../domain/entities/Routine'
import { getApiErrorMessage } from '../../../../shared/http/apiErrorMessage'
import { formatDate } from '../../../utils/formatDate'

import RoutineStructurePanel from '../routines/RoutineStructurePanel'

/** Muestra el mensaje del backend cuando la decisión falla. */
function decisionErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'No se pudo registrar la decisión. Inténtalo de nuevo.')
}

/**
 * Diálogo para validar una rutina: muestra su estructura y permite aprobarla o
 * rechazarla. Sigue el patrón del diálogo de aprobación de solicitudes: la
 * cabecera, las observaciones y los botones quedan fuera del bloque verde, que
 * solo contiene la estructura. El `<dialog>` nativo aporta foco contenido, capa
 * superior y cierre con Escape.
 */
function RoutineReviewDialog({
  routineId,
  routineName,
  creatorName,
  date,
  structure,
  isLoading,
  error,
  onDecide,
  onClose,
}: {
  routineId: number
  routineName: string
  creatorName: string
  date: string
  structure: RoutineStructure | null
  isLoading: boolean
  error: boolean
  onDecide: (input: RoutineValidationInput) => Promise<void>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [observations, setObservations] = useState('')
  const [action, setAction] = useState<RoutineValidationDecision | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  const run = async (decision: RoutineValidationDecision) => {
    setAction(decision)
    setActionError(null)

    try {
      await onDecide({
        routineId,
        decision,
        observations: decision === 'reject' ? observations.trim() : undefined,
      })
      close()
    } catch (err) {
      setActionError(decisionErrorMessage(err))
      setAction(null)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Validar la rutina «${routineName}»`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="scroll-area m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl backdrop:overflow-hidden backdrop:bg-black/40 backdrop:overscroll-contain"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#214c48]">Validar rutina</h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {creatorName} · {formatDate(date)}
          </p>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Cerrar validación de rutina"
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
        routineName={routineName}
        structure={structure}
        isLoading={isLoading}
        error={error}
        onClose={close}
      />

      {!isLoading && !error && (
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#52716d]">
              Observaciones para el entrenador
            </span>
            <textarea
              value={observations}
              onChange={(event) => setObservations(event.target.value)}
              rows={3}
              placeholder="Escribe los cambios que se han de aplicar y/o los aspectos a mejorar de la rutina."
              className="w-full rounded-xl border border-[#dce8e7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#00a699] focus:ring-2 focus:ring-[#00a699]/10"
            />
          </label>
          {!observations.trim() && (
            <p className="text-xs text-[#91a29f]">
              Las observaciones son necesarias para poder rechazar la rutina.
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => run('reject')}
              disabled={!observations.trim() || action !== null}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-100 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle size={15} /> {action === 'reject' ? 'Rechazando…' : 'Rechazar'}
            </button>
            <button
              type="button"
              onClick={() => run('approve')}
              disabled={action !== null}
              className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:opacity-50"
            >
              <CheckCircle2 size={15} /> {action === 'approve' ? 'Aprobando…' : 'Aprobar'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}

export default RoutineReviewDialog
