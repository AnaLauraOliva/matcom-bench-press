import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { Plus, Save, X } from 'lucide-react'

import type { Exercise, MuscleGroup } from '../../../../domain/entities/Exercise'
import type {
  ManualRoutineInput,
  ManualRoutineStructure,
} from '../../../../application/ports/RoutineRepository'
import type {
  RoutineBlockType,
  RoutineStructure,
} from '../../../../domain/entities/Routine'
import type { AdjustmentRequestState } from '../../../../domain/entities/RoutineAdjustmentRequest'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import { createAdjustmentRequestRepository } from '../../../../infrastructure/repositories/adjustments/adjustmentRequestRepositoryFactory'
import { createProgramRepository } from '../../../../infrastructure/repositories/programs/programRepositoryFactory'
import { createRoutineRepository } from '../../../../infrastructure/repositories/routines/routineRepositoryFactory'
import { getApiErrorMessage } from '../../../../shared/http/apiErrorMessage'

import { EditableBlockRow } from './EditableBlockRow'
import {
  collectExerciseIds,
  newEditableBlock,
  toBackendBlock,
  toEditableBlock,
  type EditableBlock,
  type EditableExercise,
} from './routineEditorModel'

const routineRepository = createRoutineRepository()
const programRepository = createProgramRepository()

/** Grupos musculares que un programa de la rutina debe cubrir. */
type ProgramMuscleGroups = {
  programName: string
  groups: MuscleGroup[]
}

type RoutineEditorProps = {
  open: boolean
  mode: 'edit' | 'adjust'
  /** Rutina a editar (sobreescribe). Obligatorio en modo edit. */
  routine?: { id: number; name: string; programNames?: string[] } | null
  /** Solicitud de ajuste que debe pasar a En revisión al crear la nueva rutina. */
  adjustmentRequestId?: number
  adjustmentRequestState?: AdjustmentRequestState
  /** Estructura inicial (opcional punto de partida). */
  structure?: RoutineStructure | null
  exercises: Exercise[]
  programs: TrainingProgramSummary[]
  onClose: () => void
  /** Se invoca con el id de la rutina guardada (creada o actualizada). */
  onSave?: (routineId: number) => void
}

/**
 * Diálogo para editar manualmente la estructura de una rutina.
 *
 * - `edit`: sobrescribe la rutina existente (PUT). Se usa para corregir una
 *   rechazada o retocar una recién generada.
 *   - `adjust`: crea una rutina nueva (POST). Se usa cuando varios clientes
 *   piden un ajuste sobre una misma rutina predeterminada.
 */
function RoutineEditor({
  open,
  mode,
  routine,
  adjustmentRequestId,
  adjustmentRequestState,
  structure,
  exercises,
  programs,
  onClose,
  onSave,
}: RoutineEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Se inicializa al montar (los llamadores montan el editor ya abierto) para
  // que el <dialog> exista en el primer render y showModal() funcione. Depender
  // de la identidad de `routine` reabría el diálogo en cada render del padre.
  const [draft, setDraft] = useState<{
    name: string
    programIds: number[]
    blocks: EditableBlock[]
  } | null>(() =>
    open
      ? {
          name: routine?.name ?? '',
          programIds: programs
            .filter((program) => routine?.programNames?.includes(program.name))
            .map((program) => program.id),
          blocks:
            structure?.blocks.map(toEditableBlock) ?? [newEditableBlock('Serie')],
        }
      : null,
  )
  const [saving, setSaving] = useState(false)
  const [createdRoutineId, setCreatedRoutineId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [programMuscleGroups, setProgramMuscleGroups] = useState<ProgramMuscleGroups[]>([])
  const [muscleGroupsError, setMuscleGroupsError] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  const resetMuscleGroups = useCallback(() => {
    setProgramMuscleGroups([])
    setMuscleGroupsError(false)
  }, [])

  // Los programas de la rutina no cambian durante la edición; se consultan una
  // vez para mostrar sus grupos musculares obligatorios.
  useEffect(() => {
    const programIds = draft?.programIds ?? []
    if (programIds.length === 0) {
      setTimeout(resetMuscleGroups, 0)
      return
    }

    let cancelled = false
    Promise.all(
      programIds.map(async (programId) => {
        const program = programs.find((item) => item.id === programId)
        if (!program) return null
        return {
          programName: program.name,
          groups: await programRepository.getMuscleGroups(programId),
        }
      }),
    )
      .then((entries) => {
        if (cancelled) return
        setProgramMuscleGroups(
          entries.filter((entry): entry is ProgramMuscleGroups => entry !== null),
        )
        setMuscleGroupsError(false)
      })
      .catch(() => {
        if (cancelled) return
        setProgramMuscleGroups([])
        setMuscleGroupsError(true)
      })

    return () => {
      cancelled = true
    }
  }, [draft?.programIds, programs, resetMuscleGroups])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  /** Actualiza un bloque (en cualquier nivel de anidación) por su id. */
  const updateBlock = useCallback(
    (blockId: string, updater: (block: EditableBlock) => EditableBlock) => {
      setDraft((current) => {
        if (!current) return current
        const walk = (blocks: EditableBlock[]): EditableBlock[] =>
          blocks.map((block) => {
            if (block.id === blockId) return updater(block)
            return {
              ...block,
              blocks: walk(block.blocks),
            }
          })
        return { ...current, blocks: walk(current.blocks) }
      })
    },
    [],
  )

  /** Actualiza un ejercicio (en cualquier nivel) por su id estable. */
  const updateExercise = useCallback(
    (exerciseId: string, updater: (exercise: EditableExercise) => EditableExercise) => {
      setDraft((current) => {
        if (!current) return current
        const walk = (blocks: EditableBlock[]): EditableBlock[] =>
          blocks.map((block) => {
            const exerciseIndex = block.exercises.findIndex(
              (e) => e.id === exerciseId,
            )
            if (exerciseIndex >= 0) {
              const next = { ...block }
              next.exercises = [...block.exercises]
              next.exercises[exerciseIndex] = updater(
                next.exercises[exerciseIndex],
              )
              return next
            }
            return { ...block, blocks: walk(block.blocks) }
          })
        return { ...current, blocks: walk(current.blocks) }
      })
    },
    [],
  )

  const setField = useCallback(
    (key: 'name', value: string) => {
      setDraft((current) => {
        if (!current) return current
        return { ...current, [key]: value }
      })
    },
    [],
  )

  const addBlock = useCallback((type: RoutineBlockType) => {
    setDraft((current) => {
      if (!current) return current
      return {
        ...current,
        blocks: [...current.blocks, newEditableBlock(type)],
      }
    })
  }, [])

  const addNestedBlock = useCallback((parentId: string) => {
    updateBlock(parentId, (block) => ({
      ...block,
      blocks: [...block.blocks, newEditableBlock('Serie')],
    }))
  }, [updateBlock])

  const removeBlock = useCallback((blockId: string) => {
    setDraft((current) => {
      if (!current) return current
      const filterBlocks = (blocks: EditableBlock[]): EditableBlock[] =>
        blocks
          .filter((block) => block.id !== blockId)
          .map((block) => ({ ...block, blocks: filterBlocks(block.blocks) }))
      return { ...current, blocks: filterBlocks(current.blocks) }
    })
  }, [])

  /** Intercambia un bloque con su hermano anterior o siguiente. */
  const moveBlock = useCallback((blockId: string, direction: -1 | 1) => {
    setDraft((current) => {
      if (!current) return current
      const walk = (blocks: EditableBlock[]): EditableBlock[] => {
        const index = blocks.findIndex((block) => block.id === blockId)
        if (index >= 0) {
          const target = index + direction
          if (target < 0 || target >= blocks.length) return blocks
          const next = [...blocks]
          ;[next[index], next[target]] = [next[target], next[index]]
          return next
        }
        return blocks.map((block) => ({ ...block, blocks: walk(block.blocks) }))
      }
      return { ...current, blocks: walk(current.blocks) }
    })
  }, [])

  const addExerciseToBlock = useCallback(
    (blockId: string, exerciseId: number) => {
      updateBlock(blockId, (block) => {
        if (block.exercises.some((e) => e.exerciseId === exerciseId)) {
          return block
        }
        return {
          ...block,
          exercises: [
            ...block.exercises,
            {
              id: crypto.randomUUID(),
              exerciseId,
              sets: '',
              repetitions: '',
              time: '',
            },
          ],
        }
      })
    },
    [updateBlock],
  )

  const removeExerciseFromBlock = useCallback(
    (exerciseInstanceId: string) => {
      setDraft((current) => {
        if (!current) return current
        const filterExercises = (blocks: EditableBlock[]): EditableBlock[] =>
          blocks.map((block) => ({
            ...block,
            exercises: block.exercises.filter((e) => e.id !== exerciseInstanceId),
            blocks: filterExercises(block.blocks),
          }))
        return { ...current, blocks: filterExercises(current.blocks) }
      })
    },
    [],
  )

  const handleSave = async () => {
    if (!draft) return
    setError(null)

    const name = draft.name.trim()
    if (!name) {
      setError('El nombre de la rutina es obligatorio.')
      return
    }
    if (draft.programIds.length === 0) {
      setError('La rutina no tiene programas asociados.')
      return
    }
    const exerciseIds = collectExerciseIds(draft.blocks)
    if (exerciseIds.length === 0) {
      setError('Añade al menos un ejercicio a la rutina.')
      return
    }

    const structure: ManualRoutineStructure = {
      version: 1,
      blocks: draft.blocks.map((block, index) => toBackendBlock(block, index)),
    }

    const input: ManualRoutineInput = {
      name,
      programIds: draft.programIds,
      exerciseIds,
      structure,
      force: false,
    }

    setSaving(true)
    let routineCreatedInThisAttempt = false
    try {
      let routineId: number
      if (mode === 'edit') {
        if (!routine) throw new Error('Falta la rutina a editar.')
        await routineRepository.updateManualRoutine(routine.id, input)
        routineId = routine.id
      } else {
        routineId = createdRoutineId ?? await routineRepository.createManualRoutine(input)
        if (createdRoutineId === null) {
          routineCreatedInThisAttempt = true
          setCreatedRoutineId(routineId)
        }
        if (adjustmentRequestId !== undefined && adjustmentRequestState === 'Pendiente') {
          await createAdjustmentRequestRepository().updateState(adjustmentRequestId, 'En revisión')
        }
      }
      onSave?.(routineId)
      close()
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'No se pudo guardar la rutina. Inténtalo de nuevo.',
      )
      setError(
        createdRoutineId !== null || routineCreatedInThisAttempt
          ? `La rutina ya se creó, pero no se pudo actualizar la solicitud: ${message} Vuelve a guardar para reintentar sin duplicar la rutina.`
          : message,
      )
    } finally {
      setSaving(false)
    }
  }

  if (!draft) return null

  const selectedPrograms = programs.filter((program) =>
    draft.programIds.includes(program.id),
  )

  const actionLabel =
    mode === 'edit' ? 'Guardar cambios' : 'Crear rutina ajustada'

  /** Renderiza recursivamente los bloques, vinculando cada uno a sus handlers por id. */
  const renderBlock = (
    block: EditableBlock,
    index: number,
    siblings: number,
  ): ReactElement => {
    return (
      <EditableBlockRow
        key={block.id}
        block={block}
        exercises={exercises}
        onChangeType={(value) =>
          updateBlock(block.id, (b) => ({ ...b, type: value }))
        }
        onChangeDuration={(value) =>
          updateBlock(block.id, (b) => ({ ...b, duration: value }))
        }
        onChangeRepetitions={(value) =>
          updateBlock(block.id, (b) => ({ ...b, repetitions: value }))
        }
        onChangeRest={(value) =>
          updateBlock(block.id, (b) => ({ ...b, rest: value }))
        }
        onAddExercise={(exerciseId) => addExerciseToBlock(block.id, exerciseId)}
        onAddNestedBlock={() => addNestedBlock(block.id)}
        onRemoveBlock={() => removeBlock(block.id)}
        onChangeExercise={(id, value) =>
          updateExercise(id, (e) => ({ ...e, exerciseId: value }))
        }
        onChangeExerciseSets={(id, value) =>
          updateExercise(id, (e) => ({ ...e, sets: value }))
        }
        onChangeExerciseRepetitions={(id, value) =>
          updateExercise(id, (e) => ({ ...e, repetitions: value }))
        }
        onChangeExerciseTime={(id, value) =>
          updateExercise(id, (e) => ({ ...e, time: value }))
        }
        onRemoveExercise={(exerciseInstanceId) => removeExerciseFromBlock(exerciseInstanceId)}
        onMoveUp={() => moveBlock(block.id, -1)}
        onMoveDown={() => moveBlock(block.id, 1)}
        canMoveUp={index > 0}
        canMoveDown={index < siblings - 1}
      >
        {block.blocks.map((nested, nestedIndex) =>
          renderBlock(nested, nestedIndex, block.blocks.length),
        )}
      </EditableBlockRow>
    )
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={mode === 'edit' ? 'Editar rutina' : 'Crear rutina ajustada'}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="scroll-area m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-bold text-[#214c48]">
            {mode === 'edit' ? 'Editar rutina' : 'Crear rutina ajustada'}
          </h2>
          <p className="mt-1 text-xs text-[#658c85]">
            {mode === 'edit'
              ? 'Modifica bloques, duración y ejercicios; se sobrescribe la misma rutina.'
              : 'Crea una rutina nueva a partir de este ajuste.'}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar"
          className="rounded-lg p-2 text-[#52716d] transition hover:bg-white"
        >
          <X size={18} />
        </button>
      </div>

      <div className="space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[#52716d]">
            Nombre de la rutina
          </span>
          <input
            value={draft.name}
            onChange={(event) => setField('name', event.target.value)}
            maxLength={100}
            className="w-full rounded-xl border border-[#dce8e7] px-3 py-3 text-sm outline-none focus:border-[#00a699]"
          />
        </label>

        <div>
          <span className="mb-3 block text-sm font-semibold text-[#52716d]">
            Programas
          </span>
          <div className="flex flex-wrap gap-2">
            {selectedPrograms.map((program) => (
              <span
                key={program.id}
                className="rounded-full border border-[#b2d8d8] bg-[#eaf5f3] px-3 py-1 text-xs font-semibold text-[#00645d]"
              >
                {program.name}
              </span>
            ))}
          </div>

          {muscleGroupsError ? (
            <p className="mt-4 text-xs text-rose-700">
              No se pudieron cargar los grupos musculares de los programas.
            </p>
          ) : (
            programMuscleGroups.length > 0 && (
              <div className="mt-6 space-y-1">
                <span className="text-sm font-semibold text-[#52716d]">
                  Grupos musculares a cubrir
                </span>
                {programMuscleGroups.map(({ programName, groups }) => (
                  <p key={programName} className="text-xs text-[#658c85]">
                    <span className="font-semibold text-[#52716d]">
                      {programName}:
                    </span>{' '}
                    {groups.length > 0
                      ? groups.map((group) => group.name).join(', ')
                      : 'sin grupos definidos'}
                  </p>
                ))}
              </div>
            )
          )}
        </div>

        <section className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-[#52716d]">
              Estructura de bloques
            </span>
            <button
              type="button"
              onClick={() => addBlock('Serie')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce8e7] bg-white px-3 py-2 text-xs font-semibold text-[#008d82] transition hover:bg-[#eaf6f4]"
            >
              <Plus size={14} /> Añadir bloque
            </button>
          </div>

          <div className="space-y-3">
            {draft.blocks.map((block, index) =>
              renderBlock(block, index, draft.blocks.length),
            )}
          </div>
        </section>
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}

      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={close}
          className="rounded-lg border border-[#dce8e7] px-5 py-2.5 text-sm font-semibold text-[#52716d] transition hover:bg-[#f7faf9]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`rounded-lg px-5 py-2.5 text-sm font-bold text-white transition ${saving ? 'opacity-60 cursor-not-allowed' : 'bg-[#004c4c] hover:bg-[#00645d]'}`}
        >
          <Save size={16} /> {saving ? 'Guardando…' : actionLabel}
        </button>
      </div>
    </dialog>
  )
}

export default RoutineEditor
