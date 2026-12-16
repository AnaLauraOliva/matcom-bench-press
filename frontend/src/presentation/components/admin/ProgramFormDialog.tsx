import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'

import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type {
  CreateProgramInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../../domain/entities/TrainingProgram'
import ScrollArea from '../common/ScrollArea'

type ProgramFormDialogProps = {
  program?: TrainingProgramSummary | null
  muscleGroups: MuscleGroup[]
  isSubmitting: boolean
  errorMessage: string | null
  onSave: (
    input: CreateProgramInput | UpdateProgramInput,
  ) => Promise<void>
  onClose: () => void
}

const EMPTY_INPUT: CreateProgramInput = {
  name: '',
  objective: '',
  description: '',
  muscleGroupIds: [],
}

function ProgramFormDialog({
  program,
  muscleGroups,
  isSubmitting,
  errorMessage,
  onSave,
  onClose,
}: ProgramFormDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [form, setForm] = useState({
    name: program?.name ?? EMPTY_INPUT.name,
    objective: program?.objective ?? EMPTY_INPUT.objective,
    description: program?.description ?? EMPTY_INPUT.description,
    active: program?.active ?? true,
    muscleGroupIds: program?.muscleGroups?.map((group) => group.id) ?? [],
  })
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  function toggleGroup(id: number) {
    setForm((current) => ({
      ...current,
      muscleGroupIds: current.muscleGroupIds.includes(id)
        ? current.muscleGroupIds.filter((item) => item !== id)
        : [...current.muscleGroupIds, id],
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError(null)

    if (form.muscleGroupIds.length === 0) {
      setLocalError('Selecciona al menos un grupo muscular.')
      return
    }

    if (program) {
      const input: UpdateProgramInput = {
        name: form.name,
        objective: form.objective,
        description: form.description,
        active: form.active,
        muscleGroupIds: form.muscleGroupIds,
      }
      await onSave(input)
      return
    }

    await onSave({
      name: form.name,
      objective: form.objective,
      description: form.description,
      muscleGroupIds: form.muscleGroupIds,
    })
  }

  const isEditing = Boolean(program)

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl overflow-hidden rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <ScrollArea className="max-h-[90vh] overflow-y-auto p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#214c48]">
              {isEditing ? 'Editar programa' : 'Nuevo programa'}
            </h2>
            <p className="mt-1 text-xs text-[#7b928e]">
              {isEditing
                ? 'Actualiza los datos y los grupos musculares del programa.'
                : 'Registra un programa con su objetivo y grupos musculares.'}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar formulario de programa"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <label className="block text-xs font-semibold text-[#52716d]">
            Nombre del programa
            <input
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Ej. Hipertrofia avanzada"
              className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
            />
          </label>

          <label className="block text-xs font-semibold text-[#52716d]">
            Objetivo
            <input
              type="text"
              required
              maxLength={300}
              value={form.objective}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  objective: event.target.value,
                }))
              }
              placeholder="Ej. Aumentar fuerza y masa muscular"
              className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
            />
          </label>

          <label className="block text-xs font-semibold text-[#52716d]">
            Descripción
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              placeholder="Describe el enfoque del ciclo de entrenamiento…"
              className="mt-2 w-full resize-none rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
            />
          </label>

          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-[#52716d]">
              Grupos musculares
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {muscleGroups.map((group) => (
                <label
                  key={group.id}
                  className="flex items-center gap-2 rounded-lg border border-[#e3ecea] px-3 py-2 text-xs text-[#315652]"
                >
                  <input
                    type="checkbox"
                    checked={form.muscleGroupIds.includes(group.id)}
                    onChange={() => toggleGroup(group.id)}
                    className="accent-[#00645d]"
                  />
                  {group.name}
                </label>
              ))}
            </div>
          </fieldset>

          {isEditing && (
            <label className="flex items-center gap-2 text-xs font-semibold text-[#52716d]">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    active: event.target.checked,
                  }))
                }
                className="accent-[#00645d]"
              />
              Programa activo
            </label>
          )}

          {localError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {localError}
            </p>
          )}
          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              disabled={isSubmitting}
              className="rounded-lg border border-[#dce8e7] px-4 py-2.5 text-sm font-semibold text-[#52716d] transition hover:bg-[#f7faf9]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? 'Guardando…'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear programa'}
            </button>
          </div>
        </form>
      </ScrollArea>
    </dialog>
  )
}

export default ProgramFormDialog
