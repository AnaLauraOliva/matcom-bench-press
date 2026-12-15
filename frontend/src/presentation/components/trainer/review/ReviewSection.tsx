import { useMemo, useState } from 'react'

import SearchField from '../../common/SearchField'
import SectionCard from '../../common/SectionCard'
import {
  routineMatchesSearch,
  type RoutineSummary,
  type RoutineValidationDecision,
  type RoutineValidationInput,
} from '../../../../domain/entities/Routine'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import RoutineListTable from '../routines/RoutineListTable'
import RoutineReviewDialog from './RoutineReviewDialog'

function resultMessage(routineName: string, decision: RoutineValidationDecision): string {
  return decision === 'approve'
    ? `La rutina «${routineName}» fue aprobada.`
    : `La rutina «${routineName}» fue rechazada y devuelta al entrenador.`
}

/**
 * Permite al jefe de sala revisar las rutinas pendientes con la misma lista y
 * buscador de la sección de Rutinas, y decidir sobre su validación en un diálogo.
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
  const [notice, setNotice] = useState<string | null>(null)
  const { selected, open, close } = useRoutineStructure()

  const visibleRoutines = useMemo(
    () => routines.filter((routine) => routineMatchesSearch(routine, searchTerm)),
    [routines, searchTerm],
  )

  const openRoutine = (routineId: number) => {
    const routine = routines.find((item) => item.id === routineId)
    if (routine) void open(routine)
  }

  const decide = async (input: RoutineValidationInput, routineName: string) => {
    await onDecide(input)
    setNotice(resultMessage(routineName, input.decision))
  }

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
        <RoutineReviewDialog
          routineId={selected.routineId}
          routineName={selected.routineName}
          creatorName={selected.creatorName}
          date={selected.date}
          structure={selected.structure}
          isLoading={selected.structure === null && !selected.error}
          error={selected.error}
          onDecide={(input) => decide(input, selected.routineName)}
          onClose={close}
        />
      )}
    </SectionCard>
  )
}

export default ReviewSection
