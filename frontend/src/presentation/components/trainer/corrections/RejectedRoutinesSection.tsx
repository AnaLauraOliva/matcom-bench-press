import { useMemo, useState } from 'react'
import { BookOpen, Eye, Wrench } from 'lucide-react'

import type { Exercise } from '../../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import { rejectedRoutinesToCorrect, type RoutineSummary } from '../../../../domain/entities/Routine'
import type { RoutineStructure } from '../../../../domain/entities/Routine'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'
import { createRoutineRepository } from '../../../../infrastructure/repositories/routines/routineRepositoryFactory'

import DescriptionDialog from '../../common/DescriptionDialog'
import ScrollArea from '../../common/ScrollArea'
import SectionCard from '../../common/SectionCard'
import RoutineEditor from '../editor/RoutineEditor'
import RoutineStructureDialog from '../routines/RoutineStructureDialog'

const routineRepository = createRoutineRepository()

/**
 * Lista las rutinas creadas por el entrenador rechazadas por un jefe de sala,
 * con las observaciones recibidas y la estructura de cada una.
 */
function RejectedRoutinesSection({
  routines,
  creatorId,
  exercises,
  programs,
  onCorrect,
}: {
  routines: RoutineSummary[]
  creatorId: number
  exercises: Exercise[]
  programs: TrainingProgramSummary[]
  /** Se invoca cuando el entrenador termina de corregir una rutina rechazada. */
  onCorrect?: () => void
}) {
  const { selected, open, close } = useRoutineStructure()
  const [observationsRoutine, setObservationsRoutine] = useState<RoutineSummary | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingRoutine, setEditingRoutine] = useState<RoutineSummary | null>(null)
  const [editingStructure, setEditingStructure] = useState<RoutineStructure | null>(null)
  const [editorLoadError, setEditorLoadError] = useState<string | null>(null)

  const rejected = useMemo(
    () => rejectedRoutinesToCorrect(routines, creatorId),
    [routines, creatorId],
  )

  const handleSaveEditor = () => {
    setEditorOpen(false)
    setEditingRoutine(null)
    setEditingStructure(null)
    onCorrect?.()
  }

  return (
    <SectionCard>
      <div className="mb-5">
        <h2 className="font-bold text-[#214c48]">Rutinas rechazadas</h2>
        <p className="mt-1 text-xs text-[#91a29f]">
          {rejected.length === 1
            ? '1 rutina devuelta para corregir'
            : `${rejected.length} rutinas devueltas para corregir`}
        </p>
      </div>

      {rejected.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No tienes rutinas rechazadas pendientes de corregir.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto">
          <table className="w-full min-w-176 text-left text-sm">
            <thead>
              <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                <th className="px-3 py-3 font-bold">Nombre</th>
                <th className="px-3 py-3 font-bold">Programa</th>
                <th className="px-3 py-3 font-bold">Estructura</th>
                <th className="px-3 py-3 font-bold">Observaciones</th>
                <th className="px-3 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rejected.map((routine) => (
                <tr key={routine.id} className="border-b border-[#f0f4f3] last:border-0">
                  <td className="px-3 py-4 font-semibold text-[#315652]">{routine.name}</td>
                  <td className="px-3 py-4 text-[#718783]">
                    {routine.programNames.join(', ') || '—'}
                  </td>
                  <td className="px-3 py-4">
                    <button
                      type="button"
                      aria-label={`Ver la estructura de ${routine.name}`}
                      onClick={() => void open(routine)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <Eye size={15} />
                      Ver
                    </button>
                  </td>
                  <td className="max-w-xs px-3 py-4">
                    <button
                      type="button"
                      aria-label={`Leer las observaciones de ${routine.name}`}
                      onClick={() => setObservationsRoutine(routine)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <BookOpen size={15} />
                      Leer observaciones
                    </button>
                  </td>
                  <td className="px-3 py-4">
                    <button
                      type="button"
                      onClick={async () => {
                        setEditingRoutine(routine)
                        setEditingStructure(null)
                        setEditorLoadError(null)
                        try {
                          const structure =
                            await routineRepository.getStructure(routine.id)
                          setEditingStructure(structure)
                          setEditorOpen(true)
                        } catch {
                          setEditingRoutine(null)
                          setEditingStructure(null)
                          setEditorLoadError('No se pudo cargar la estructura de la rutina. No se abrirá el editor para evitar sobrescribirla vacía.')
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <Wrench size={15} />
                      Corregir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {editorLoadError && <p role="alert" className="mt-3 text-sm text-rose-700">{editorLoadError}</p>}

      {selected && (
        <RoutineStructureDialog
          routineName={selected.routineName}
          structure={selected.structure}
          isLoading={selected.structure === null && !selected.error}
          error={selected.error}
          onClose={close}
        />
      )}

      {observationsRoutine && (
        <DescriptionDialog
          title={observationsRoutine.name}
          subtitle="Observaciones de la validación"
          description={observationsRoutine.validationObservations ?? ''}
          onClose={() => setObservationsRoutine(null)}
        />
      )}

      {editorOpen && editingRoutine && (
        <RoutineEditor
          open={editorOpen}
          mode="edit"
          routine={{
            id: editingRoutine.id,
            name: editingRoutine.name,
            programNames: editingRoutine.programNames,
          }}
          structure={editingStructure}
          exercises={exercises}
          programs={programs}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveEditor}
        />
      )}
    </SectionCard>
  )
}

export default RejectedRoutinesSection
