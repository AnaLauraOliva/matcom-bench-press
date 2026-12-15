import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'

import type { Exercise } from '../../../../domain/entities/Exercise'
import type { RoutineBlockType } from '../../../../domain/entities/Routine'
import CustomSelect from '../../common/CustomSelect'
import NumberField from '../../common/NumberField'
import type { EditableBlock } from './routineEditorModel'

const BLOCK_TYPES: RoutineBlockType[] = [
  'Calentamiento',
  'Circuito',
  'Serie',
  'Descanso',
]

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
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
  children: ReactNode
}

/** Fila de un bloque editable; sus sub-bloques se pasan como `children`. */
export function EditableBlockRow({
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
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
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
        <div className="w-40">
          <CustomSelect
            value={block.type}
            options={BLOCK_TYPES.map((type) => ({ value: type, label: type }))}
            placeholder="Tipo de bloque"
            onChange={(value) => onChangeType(value as RoutineBlockType)}
            ariaLabel="Tipo de bloque"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            aria-label="Subir bloque"
            className="rounded-lg p-2 text-[#b3c1bf] transition hover:bg-[#f7faf9] hover:text-[#00645d] disabled:cursor-not-allowed disabled:text-[#dbe5e3] disabled:hover:bg-transparent"
          >
            <ArrowUp size={17} />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            aria-label="Bajar bloque"
            className="rounded-lg p-2 text-[#b3c1bf] transition hover:bg-[#f7faf9] hover:text-[#00645d] disabled:cursor-not-allowed disabled:text-[#dbe5e3] disabled:hover:bg-transparent"
          >
            <ArrowDown size={17} />
          </button>
          <button
            type="button"
            onClick={onRemoveBlock}
            aria-label="Eliminar bloque"
            className="rounded-lg p-2 text-[#b3c1bf] transition hover:bg-[#f7faf9] hover:text-rose-700"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 text-sm">
        <div className="col-span-4 sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Duración (segundos)
          </label>
          <NumberField
            value={block.duration}
            onChange={onChangeDuration}
            min={0}
            max={9999}
          />
        </div>
        <div className="col-span-4 sm:col-span-1">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Repeticiones
          </label>
          <NumberField
            value={block.repetitions}
            onChange={onChangeRepetitions}
            min={0}
            max={9999}
          />
        </div>
        <div className="col-span-4 sm:col-span-1">
          <label className="mb-1 block text-xs font-semibold text-[#52716d]">
            Descanso (segundos)
          </label>
          <NumberField
            value={block.rest}
            onChange={onChangeRest}
            min={0}
            max={9999}
          />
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
        <div className="w-48">
          <CustomSelect
            value={addExerciseValue}
            options={availableExercises.map((exercise) => ({
              value: String(exercise.id),
              label: exercise.name,
            }))}
            placeholder="Elegir ejercicio"
            onChange={setAddExerciseValue}
            disabled={availableExercises.length === 0}
            ariaLabel="Seleccionar ejercicio para añadir"
          />
        </div>
        <button
          type="button"
          onClick={handleAddExercise}
          disabled={!addExerciseValue || availableExercises.length === 0}
          aria-label="Añadir ejercicio"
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
                  <div className="w-44">
                    <CustomSelect
                      value={String(exercise.exerciseId)}
                      options={exercises.map((exerciseOption) => ({
                        value: String(exerciseOption.id),
                        label: exerciseOption.name,
                      }))}
                      placeholder="Seleccionar ejercicio"
                      onChange={(value) =>
                        onChangeExercise(exercise.id, Number(value))
                      }
                      ariaLabel="Ejercicio del bloque"
                    />
                  </div>
                  <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:flex-1">
                    <label className="min-w-0">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Series</span>
                      <NumberField
                        value={exercise.sets}
                        onChange={(value) => onChangeExerciseSets(exercise.id, value)}
                        min={1}
                        max={9999}
                      />
                    </label>
                    <label className="min-w-0">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Reps.</span>
                      <NumberField
                        value={exercise.repetitions}
                        onChange={(value) => onChangeExerciseRepetitions(exercise.id, value)}
                        min={1}
                        max={9999}
                      />
                    </label>
                    <label className="min-w-0">
                      <span className="mb-1 block text-[10px] font-semibold text-[#718783]">Tiempo (s)</span>
                      <NumberField
                        value={exercise.time}
                        onChange={(value) => onChangeExerciseTime(exercise.id, value)}
                        min={1}
                        max={9999}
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
