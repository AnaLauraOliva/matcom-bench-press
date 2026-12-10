import { useMemo, useState } from 'react'

import SearchField from '../common/SearchField'
import {
  routineMatchesSearch,
  totalAssignedClients,
  type RoutineSummary,
} from '../../../domain/entities/Routine'
import { useRoutineStructure } from '../../hooks/useRoutineStructure'

import RoutineListTable from './RoutineListTable'
import RoutineStructurePanel from './RoutineStructurePanel'

/**
 * Lista las rutinas visibles con búsqueda por rutina, programa o creador y
 * muestra la estructura de la rutina seleccionada.
 */
function RoutinesSection({
  routines,
  creatorId,
  initialSearch = '',
}: {
  routines: RoutineSummary[]
  creatorId: number
  initialSearch?: string
}) {
  const [searchTerm, setSearchTerm] = useState(initialSearch)
  const { selected: selectedStructure, open, close } = useRoutineStructure()

  const visibleRoutines = useMemo(
    () => routines.filter((routine) => routineMatchesSearch(routine, searchTerm)),
    [routines, searchTerm],
  )

  const totalClients = totalAssignedClients(routines, creatorId)

  return (
    <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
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
        />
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
    </section>
  )
}

export default RoutinesSection
