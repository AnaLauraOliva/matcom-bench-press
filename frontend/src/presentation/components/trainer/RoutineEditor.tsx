import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { Plus, Save, Trash2, X } from 'lucide-react'

import type { Exercise } from '../../../domain/entities/Exercise'
import type {
  ManualRoutineBlock,
  ManualRoutineBlockExercise,
  ManualRoutineInput,
  ManualRoutineStructure,
} from '../../../application/ports/RoutineRepository'
import type {
  RoutineBlockType,
  RoutineStructure,
  RoutineStructureBlock,
} from '../../../domain/entities/Routine'
import type { AdjustmentRequestState } from '../../../domain/entities/RoutineAdjustmentRequest'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'
import { createAdjustmentRequestRepository } from '../../../infrastructure/repositories/adjustmentRequestRepositoryFactory'
import { createRoutineRepository } from '../../../infrastructure/repositories/routineRepositoryFactory'

const routineRepository = createRoutineRepository()

const BLOCK_TYPES: RoutineBlockType[] = [
  'Calentamiento',
  'Circuito',
  'Serie',
  'Descanso',
]

type EditableExercise = {
  id: string
  exerciseId: number
  sets: string
  repetitions: string
  time: string
}

type EditableBlock = {
  id: string
  type: RoutineBlockType
  duration: string
  repetitions: string
  rest: string
  exercises: EditableExercise[]
  blocks: EditableBlock[]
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

function parseNullableInt(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

function toEditableBlock(block: RoutineStructureBlock): EditableBlock {
  return {
    id: crypto.randomUUID(),
    type: block.type,
    duration: String(block.duration ?? ''),
    repetitions: String(block.repetitions ?? ''),
    rest: String(block.rest ?? ''),
    exercises: block.exercises.map((exercise) => ({
      id: crypto.randomUUID(),
      exerciseId: exercise.exerciseId,
      sets: String(exercise.sets ?? ''),
      repetitions: String(exercise.repetitions ?? ''),
      time: String(exercise.time ?? ''),
    })),
    blocks: block.blocks.map(toEditableBlock),
  }
}

function newEditableBlock(type: RoutineBlockType): EditableBlock {
  return {
    id: crypto.randomUUID(),
    type,
    duration: '',
    repetitions: '',
    rest: '',
    exercises: [],
    blocks: [],
  }
}

function toBackendBlock(block: EditableBlock, index: number): ManualRoutineBlock {
  return {
    type: block.type,
    order: index + 1,
    duration: parseNullableInt(block.duration),
    repetitions: parseNullableInt(block.repetitions),
    rest: parseNullableInt(block.rest),
    exercises: block.exercises.map(
      (exercise, exerciseIndex): ManualRoutineBlockExercise => ({
        exerciseId: exercise.exerciseId,
        order: exerciseIndex + 1,
        sets: parseNullableInt(exercise.sets),
        repetitions: parseNullableInt(exercise.repetitions),
        time: parseNullableInt(exercise.time),
      }),
    ),
    blocks: block.blocks.map((nested, nestedIndex) =>
      toBackendBlock(nested, nestedIndex),
    ),
  }
}

function collectExerciseIds(blocks: readonly EditableBlock[]): number[] {
  const ids = new Set<number>()
  const walk = (items: readonly EditableBlock[]) => {
    for (const block of items) {
      for (const exercise of block.exercises) ids.add(exercise.exerciseId)
      walk(block.blocks)
    }
  }
  walk(blocks)
  return [...ids]
}

function NullableNumberField({
  value,
  onChange,
  className = 'w-full',
}: {
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <input
      type="number"
      min="0"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${className} rounded-xl border border-[#dce8e7] px-3 py-2 text-sm outline-none focus:border-[#00a699]`}
    />
  )
}

type EditableBlockRowProps = {
  block: EditableBlock
  exercises: Exercise[]
  onChangeType: (value: RoutineBlockType) => void
  onChangeDuration: (value: string) => void
  onChangeRepetitions: (value: string) => void
  onChangeRest: (value: string) => void
  onAddExercise: (exerciseId: number) => void
  onAddNestedBlock: () => void
  onRemoveBlock: () => void
  onChangeExercise: (exerciseId: string, value: number) => void
  onChangeExerciseSets: (exerciseId: string, value: string) => void
  onChangeExerciseRepetitions: (exerciseId: string, value: string) => void
  onChangeExerciseTime: (exerciseId: string, value: string) => void
  onRemoveExercise: (exerciseInstanceId: string) => void
  children: ReactNode
}

/** Fila de un bloque editable; sus sub-bloques se pasan como `children`. */
function EditableBlockRow({
  block,
  exercises,
  onChangeType,
  onChangeDuration,
  onChangeRepetitions,
  onChangeRest,
  onAddExercise,
  onAddNestedBlock,
  onRemoveBlock,
  onChangeExercise,
  onChangeExerciseSets,
  onChangeExerciseRepetitions,
  onChangeExerciseTime,
  onRemoveExercise,
  children,
}: EditableBlockRowProps) {
  const [addExerciseValue, setAddExerciseValue] = useState('')

  const presentExerciseIds = useMemo(
    () => new Set(block.exercises.map((e) => e.exerciseId)),
    [block.exercises],
  )

  const availableExercises = exercises.filter(
    (exercise) => !presentExerciseIds.has(exercise.id),
  )

  const handleAddExercise = () => {
    const id = Number(addExerciseValue)
    if (!id || presentExerciseIds.has(id)) return
    onAddExercise(id)
    setAddExerciseValue('')
  }

  return (
    <section className="mt-4 rounded-2xl border border-[#cce8e2] bg-[#f0faf7] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#315652]">{block.type}</span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#91a29f]">
            bloque
          </span>
        </div>

        <select
          value={block.type}
          onChange={(event) => onChangeType(event.target.value as RoutineBlockType)}
          disabled={block.exercises.length > 0 || block.blocks.length > 0}
          className="rounded-xl border border-[#dce8e7] bg-white px-3 py-2 text-sm outline-none focus:border-[#00a699] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {BLOCK_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onRemoveBlock}
          aria-label="Eliminar bloque"
          className="rounded-lg p-2 text-[#b3c1bf] transition hover:bg-[#f7faf9] hover:text-rose-700"
        >
          <Trash2 size={17} />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 text-sm">
        <div className="col-span-4 sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Duración (segundos)
          </label>
          <NullableNumberField value={block.duration} onChange={onChangeDuration} />
        </div>
        <div className="col-span-4 sm:col-span-1">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Repeticiones
          </label>
          <NullableNumberField
            value={block.repetitions}
            onChange={onChangeRepetitions}
          />
        </div>
        <div className="col-span-4 sm:col-span-1">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Descanso (segundos)
          </label>
          <NullableNumberField value={block.rest} onChange={onChangeRest} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 items-end">
        <button
          type="button"
          onClick={onAddNestedBlock}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce8e7] bg-white px-3 py-2 text-xs font-semibold text-[#008d82] transition hover:bg-[#eaf6f4]"
        >
          <Plus size={14} /> Sub-bloque
        </button>
        <select
          value={addExerciseValue}
          onChange={(event) => setAddExerciseValue(event.target.value)}
          disabled={availableExercises.length === 0}
          className="rounded-xl border border-[#dce8e7] bg-white px-3 py-2 text-sm outline-none focus:border-[#00a699] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Añadir ejercicio</option>
          {availableExercises.map((exercise) => (
            <option key={exercise.id} value={String(exercise.id)}>
              {exercise.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAddExercise}
          disabled={!addExerciseValue || availableExercises.length === 0}
          className="rounded-lg border border-[#dce8e7] bg-white px-3 py-2 text-xs font-semibold text-[#008d82] transition hover:bg-[#eaf6f4] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={14} />
        </button>
      </div>

      {block.exercises.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-[#52716d]">
            Ejercicios del bloque
          </p>
          <ul className="space-y-2">
            {block.exercises.map((exercise) => {
              return (
                <li
                  key={exercise.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#edf2f1] bg-white px-3 py-2"
                >
                  <select
                    value={String(exercise.exerciseId)}
                    onChange={(event) =>
                      onChangeExercise(exercise.id, Number(event.target.value))
                    }
                    className="min-w-[140px] rounded-xl border border-[#dce8e7] bg-white px-3 py-2 text-sm outline-none focus:border-[#00a699]"
                  >
                    <option value="">Seleccionar ejercicio</option>
                    {exercises.map((exerciseOption) => (
                      <option
                        key={exerciseOption.id}
                        value={String(exerciseOption.id)}
                      >
                        {exerciseOption.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="w-20">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Series</span>
                      <NullableNumberField
                        value={exercise.sets}
                        onChange={(value) => onChangeExerciseSets(exercise.id, value)}
                        className="w-full"
                      />
                    </label>
                    <label className="w-20">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Reps.</span>
                      <NullableNumberField
                        value={exercise.repetitions}
                        onChange={(value) => onChangeExerciseRepetitions(exercise.id, value)}
                        className="w-full"
                      />
                    </label>
                    <label className="w-20">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Tiempo (s)</span>
                      <NullableNumberField
                        value={exercise.time}
                        onChange={(value) => onChangeExerciseTime(exercise.id, value)}
                        className="w-full"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveExercise(exercise.id)}
                    aria-label="Eliminar ejercicio"
                    className="rounded-lg p-1.5 text-[#b3c1bf] transition hover:bg-[#f7faf9] hover:text-rose-700"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {children && (
        <div className="mt-4 space-y-3 border-l-2 border-[#e3ecea] pl-4">
          {children}
        </div>
      )}
    </section>
  )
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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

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
    } catch {
      setError(
        createdRoutineId !== null || routineCreatedInThisAttempt
          ? 'La rutina ya se creó, pero no se pudo actualizar la solicitud. Vuelve a guardar para reintentar sin duplicar la rutina.'
          : 'No se pudo guardar la rutina. Inténtalo de nuevo.',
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
  const renderBlock = (block: EditableBlock): ReactElement => {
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
      >
        {block.blocks.map(renderBlock)}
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

        <div className="space-y-2">
          <span className="text-sm font-semibold text-[#52716d]">Programas</span>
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
            {draft.blocks.map(renderBlock)}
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
