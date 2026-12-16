import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'

import type { AdminUser } from '../../../domain/entities/AdminUser'
import type {
  ProgramEnrollmentState,
} from '../../../domain/entities/ClientProfile'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'

const STATE_OPTIONS = [
  { value: 'Activo', label: 'Activo' },
  { value: 'Inactivo', label: 'Inactivo' },
  { value: 'Completado', label: 'Completado' },
]

type EnrollClientDialogProps = {
  program: TrainingProgramSummary
  clients: AdminUser[]
  isSubmitting: boolean
  errorMessage: string | null
  onSave: (input: {
    programId: number
    clientId: number
    state?: ProgramEnrollmentState
  }) => Promise<void>
  onClose: () => void
}

function EnrollClientDialog({
  program,
  clients,
  isSubmitting,
  errorMessage,
  onSave,
  onClose,
}: EnrollClientDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [clientId, setClientId] = useState('')
  const [state, setState] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError(null)

    if (!clientId) {
      setLocalError('Selecciona un cliente.')
      return
    }

    await onSave({
      programId: program.id,
      clientId: Number(clientId),
      ...(state ? { state: state as ProgramEnrollmentState } : {}),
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
              Inscribir cliente
            </h2>
            <p className="mt-1 text-xs text-[#7b928e]">
              {program.name} · registra o actualiza la inscripción de un
              cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar inscripción de cliente"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Cliente</span>
            <CustomSelect
              ariaLabel="Cliente a inscribir"
              value={clientId}
              options={clients.map((client) => ({
                value: String(client.idUser),
                label: `${client.name}${client.active ? '' : ' (inactivo)'}`,
              }))}
              placeholder="Selecciona un cliente"
              onChange={setClientId}
              disabled={isSubmitting}
            />
          </div>

          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">
              Estado de la inscripción (opcional)
            </span>
            <CustomSelect
              ariaLabel="Estado de la inscripción"
              value={state}
              options={STATE_OPTIONS}
              placeholder="Según solicitud pendiente"
              onChange={setState}
              disabled={isSubmitting}
            />
          </div>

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
              {isSubmitting ? 'Inscribiendo…' : 'Inscribir cliente'}
            </button>
          </div>
        </form>
      </ScrollArea>
    </dialog>
  )
}

export default EnrollClientDialog
