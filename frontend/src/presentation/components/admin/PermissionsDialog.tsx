import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'

import type { AdminUser } from '../../../domain/entities/AdminUser'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'

type PermissionsDialogProps = {
  program: TrainingProgramSummary
  trainers: AdminUser[]
  isSubmitting: boolean
  errorMessage: string | null
  onSave: (input: {
    programId: number
    trainerId: number
    canGenerate: boolean
    canValidate: boolean
  }) => Promise<void>
  onClose: () => void
}

function PermissionsDialog({
  program,
  trainers,
  isSubmitting,
  errorMessage,
  onSave,
  onClose,
}: PermissionsDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [trainerId, setTrainerId] = useState('')
  const [canGenerate, setCanGenerate] = useState(false)
  const [canValidate, setCanValidate] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const trainer = trainers.find((item) => item.idUser === Number(trainerId))
  const canAssignValidation = trainer?.role === 'HEAD_TRAINER'

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  function handleTrainerChange(value: string) {
    setTrainerId(value)
    const selected = trainers.find((item) => item.idUser === Number(value))
    if (selected?.role !== 'HEAD_TRAINER') setCanValidate(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError(null)

    if (!trainerId) {
      setLocalError('Selecciona un entrenador.')
      return
    }

    const selected = trainers.find((item) => item.idUser === Number(trainerId))
    if (canValidate && selected?.role !== 'HEAD_TRAINER') {
      setLocalError('Solo un jefe de sala puede validar rutinas.')
      return
    }

    await onSave({
      programId: program.id,
      trainerId: Number(trainerId),
      canGenerate,
      canValidate,
    })
  }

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
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-lg overflow-hidden rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <ScrollArea className="max-h-[90vh] overflow-y-auto p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#214c48]">
              Permisos del programa
            </h2>
            <p className="mt-1 text-xs text-[#7b928e]">
              {program.name} · define qué entrenador puede generar o validar
              rutinas.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar permisos del programa"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Entrenador</span>
            <CustomSelect
              ariaLabel="Entrenador del programa"
              value={trainerId}
              options={trainers.map((trainer) => ({
                value: String(trainer.idUser),
                label: `${trainer.name}${trainer.active ? '' : ' (inactivo)'}`,
              }))}
              placeholder="Selecciona un entrenador"
              onChange={handleTrainerChange}
              disabled={isSubmitting}
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-[#e3ecea] p-3 text-sm text-[#315652]">
            <input
              type="checkbox"
              checked={canGenerate}
              onChange={(event) => setCanGenerate(event.target.checked)}
              className="mt-1 accent-[#00645d]"
            />
            <span>
              <span className="block font-semibold">Puede generar rutinas</span>
              <span className="text-xs text-[#7b928e]">
                Autoriza la creación de rutinas en este programa.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#e3ecea] p-3 text-sm text-[#315652]">
              <input
                type="checkbox"
                checked={canValidate}
                onChange={(event) => setCanValidate(event.target.checked)}
                disabled={!canAssignValidation || isSubmitting}
                className="mt-1 accent-[#00645d] disabled:cursor-not-allowed disabled:opacity-50"
              />
            <span>
              <span className="block font-semibold">Puede validar rutinas</span>
              <span className="text-xs text-[#7b928e]">
                Solo debe marcarse para jefes de sala.
              </span>
            </span>
          </label>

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
              {isSubmitting ? 'Guardando…' : 'Guardar permisos'}
            </button>
          </div>
        </form>
      </ScrollArea>
    </dialog>
  )
}

export default PermissionsDialog
