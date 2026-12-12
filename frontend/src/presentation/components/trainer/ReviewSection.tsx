import { useMemo, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

import ConfirmDialog from '../common/ConfirmDialog'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'
import {
  routineMatchesSearch,
  type RoutineSummary,
  type RoutineValidationDecision,
  type RoutineValidationInput,
} from '../../../domain/entities/Routine'
import { useRoutineStructure } from '../../hooks/useRoutineStructure'
import { getApiErrorMessage } from '../../utils/apiErrorMessage'

import RoutineListTable from './RoutineListTable'
import RoutineStructurePanel from './RoutineStructurePanel'

const CONFIRMATIONS: Record<
  RoutineValidationDecision,
  { title: string; confirmLabel: string; confirmTone: 'primary' | 'danger' }
> = {
  approve: { title: 'Aprobar rutina', confirmLabel: 'Aprobar', confirmTone: 'primary' },
  reject: { title: 'Rechazar rutina', confirmLabel: 'Rechazar', confirmTone: 'danger' },
}

function confirmationMessage(routineName: string, creatorName: string, decision: RoutineValidationDecision): string {
  return decision === 'approve'
    ? `¿Aprobar la rutina «${routineName}»?`
    : `Se devolverá la rutina «${routineName}» a ${creatorName} con las observaciones indicadas para la confección de una nueva rutina.`
}

function resultMessage(routineName: string, decision: RoutineValidationDecision): string {
  return decision === 'approve'
    ? `La rutina «${routineName}» fue aprobada.`
    : `La rutina «${routineName}» fue rechazada y devuelta al entrenador. Aún no está implementada la bandeja que recibe las rutinas rechazadas para corregirlas.`
}

/** Muestra el mensaje del backend cuando la decisión falla. */
function decisionErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'No se pudo registrar la decisión. Inténtalo de nuevo.')
}

/**
 * Permite al jefe de sala revisar las rutinas pendientes con la misma lista y
 * buscador de la sección de Rutinas, y decidir sobre su validación.
 */
function ReviewSection({
  routines,
  creatorId,
  onDecide,
}: {
  routines: RoutineSummary[]
  creatorId: number
  onDecide: (input: RoutineValidationInput) => Promise<void>
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [observations, setObservations] = useState('')
  const [pendingDecision, setPendingDecision] = useState<RoutineValidationDecision | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const { selected, open, close } = useRoutineStructure()

  const visibleRoutines = useMemo(
    () => routines.filter((routine) => routineMatchesSearch(routine, searchTerm)),
    [routines, searchTerm],
  )

  const openRoutine = (routineId: number) => {
    const routine = routines.find((item) => item.id === routineId)
    if (!routine) return

    setObservations('')
    setActionError(null)
    void open(routine)
  }

  const askDecision = (decision: RoutineValidationDecision) => {
    if (decision === 'reject' && !observations.trim()) {
      setActionError('Escribe las observaciones para rechazar la rutina.')
      return
    }

    setActionError(null)
    setPendingDecision(decision)
  }

  const confirmDecision = async () => {
    if (!selected || !pendingDecision || submitting) return

    setSubmitting(true)
    try {
      await onDecide({
        routineId: selected.routineId,
        decision: pendingDecision,
        observations: pendingDecision === 'reject' ? observations.trim() : undefined,
      })
      setNotice(resultMessage(selected.routineName, pendingDecision))
      setObservations('')
      setPendingDecision(null)
      close()
    } catch (error) {
      setActionError(decisionErrorMessage(error))
      setPendingDecision(null)
    } finally {
      setSubmitting(false)
    }
  }

  const confirmation = pendingDecision ? CONFIRMATIONS[pendingDecision] : null

  return (
    <SectionCard>
      <div className="mb-4">
        <h2 className="font-bold text-[#214c48]">Rutinas pendientes de validación</h2>
        <p className="mt-1 text-xs text-[#91a29f]">
          {visibleRoutines.length}{' '}
          {visibleRoutines.length === 1 ? 'rutina pendiente' : 'rutinas pendientes'}
        </p>
      </div>

      <div className="mb-4">
        <SearchField
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Buscar por rutina, programa o creador"
          ariaLabel="Buscar rutinas pendientes"
        />
      </div>

      {notice && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}

      {routines.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">No hay rutinas pendientes de validación.</p>
      ) : visibleRoutines.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">No hay rutinas que coincidan con la búsqueda.</p>
      ) : (
        <RoutineListTable
          routines={visibleRoutines}
          creatorId={creatorId}
          showStatus={false}
          showClients={false}
          onValidate={openRoutine}
        />
      )}

      {selected && (
        <RoutineStructurePanel
          routineName={selected.routineName}
          structure={selected.structure}
          isLoading={selected.structure === null && !selected.error}
          error={selected.error}
          onClose={close}
          footer={
            <div className="space-y-4">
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

              {actionError && (
                <p role="alert" className="text-sm text-rose-700">
                  {actionError}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => askDecision('reject')}
                  disabled={!observations.trim() || submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-100 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <XCircle size={15} /> Rechazar
                </button>
                <button
                  type="button"
                  onClick={() => askDecision('approve')}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:opacity-50"
                >
                  <CheckCircle2 size={15} /> Aprobar
                </button>
              </div>
            </div>
          }
        />
      )}

      {confirmation && selected && pendingDecision && (
        <ConfirmDialog
          title={confirmation.title}
          message={confirmationMessage(selected.routineName, selected.creatorName, pendingDecision)}
          confirmLabel={submitting ? 'Registrando…' : confirmation.confirmLabel}
          confirmTone={confirmation.confirmTone}
          onConfirm={confirmDecision}
          onCancel={() => setPendingDecision(null)}
        />
      )}
    </SectionCard>
  )
}

export default ReviewSection
