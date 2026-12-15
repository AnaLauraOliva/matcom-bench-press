import { useCallback, useMemo, useState } from 'react'

import SearchField from '../../common/SearchField'
import SectionCard from '../../common/SectionCard'
import ConfirmDialog from '../../common/ConfirmDialog'
import {
  canDeleteRoutine,
  routineMatchesSearch,
  totalAssignedClients,
  type RoutineSummary,
} from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import RoutineListTable from './RoutineListTable'
import RoutineStructureDialog from './RoutineStructureDialog'

/**
 * Lista las rutinas visibles con búsqueda por rutina, programa o creador y
 * muestra la estructura de la rutina seleccionada en un diálogo modal.
 *
 * Incluye una acción de eliminar por fila: los entrenadores solo borran las
 * que crearon y los jefes de sala además las que pueden validar, siempre que
 * no tengan clientes asignados. Se pide confirmación antes de borrar.
 */
function RoutinesSection({
  routines,
  creatorId,
  isHeadTrainer,
  programs,
  initialSearch = '',
  onDelete,
}: {
  routines: RoutineSummary[]
  creatorId: number
  isHeadTrainer: boolean
  programs: TrainingProgramSummary[]
  initialSearch?: string
  onDelete?: (routineId: number) => Promise<void>
}) {
  const [searchTerm, setSearchTerm] = useState(initialSearch)
  const [routineToDelete, setRoutineToDelete] = useState<RoutineSummary | null>(null)
  const { selected: selectedStructure, open, close } = useRoutineStructure()

  const visibleRoutines = useMemo(
    () => routines.filter((routine) => routineMatchesSearch(routine, searchTerm)),
    [routines, searchTerm],
  )

  const totalClients = totalAssignedClients(routines, creatorId)

  const validatableProgramNames = useMemo(
    () => programs.filter((program) => program.canValidate).map((program) => program.name),
    [programs],
  )

  const canDelete = useCallback(
    (routine: RoutineSummary) =>
      canDeleteRoutine({
        routine,
        creatorId,
        isHeadTrainer,
        validatableProgramNames,
      }),
    [creatorId, isHeadTrainer, validatableProgramNames],
  )

  const handleDelete = async (routineId: number) => {
    setRoutineToDelete(null)
    if (onDelete) await onDelete(routineId)
  }

  return (
    <SectionCard>
      <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-bold text-[#214c48]">Rutinas de tus programas</h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {visibleRoutines.length} {visibleRoutines.length === 1 ? 'rutina encontrada' : 'rutinas encontradas'}
          </p>
        </div>

        <div className="rounded-xl border border-[#cce8e2] bg-[#f0faf7] px-4 py-3">
          <p className="text-xs font-semibold text-[#658c85]">Total de clientes asignados</p>
          <p className="text-2xl font-extrabold text-[#176b60]">{totalClients}</p>
          <p className="text-xs text-[#658c85]">en tus rutinas</p>
        </div>
      </div>

      <div className="mb-5">
        <SearchField
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Buscar por rutina, programa o creador"
          ariaLabel="Buscar rutinas"
        />
      </div>

      {visibleRoutines.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No hay rutinas que coincidan con la búsqueda.
        </p>
      ) : (
        <RoutineListTable
          routines={visibleRoutines}
          creatorId={creatorId}
          onViewStructure={(routineId) => {
            const routine = routines.find((item) => item.id === routineId)
            if (routine) open(routine)
          }}
          onDelete={(routineId) => setRoutineToDelete(routines.find((item) => item.id === routineId) ?? null)}
          canDelete={canDelete}
        />
      )}

      {selectedStructure && (
        <RoutineStructureDialog
          routineName={selectedStructure.routineName}
          structure={selectedStructure.structure}
          isLoading={selectedStructure.structure === null && !selectedStructure.error}
          error={selectedStructure.error}
          onClose={close}
        />
      )}

      {routineToDelete && (
        <ConfirmDialog
          title={`¿Eliminar «${routineToDelete.name}»?`}
          message="¿Estás seguro de que quieres eliminarla?"
          confirmLabel="Sí, eliminar"
          confirmTone="danger"
          onConfirm={() => handleDelete(routineToDelete.id)}
          onCancel={() => setRoutineToDelete(null)}
        />
      )}
    </SectionCard>
  )
}

export default RoutinesSection
