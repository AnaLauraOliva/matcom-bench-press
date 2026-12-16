import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'

import type { ManagedLocation } from '../../../domain/entities/Location'

type LocationFormDialogProps = {
  location?: ManagedLocation | null
  isSubmitting: boolean
  errorMessage: string | null
  onSave: (input: { name: string; address: string }) => Promise<void>
  onClose: () => void
}

/**
 * Modal para crear o editar una sede del gimnasio.
 */
function LocationFormDialog({
  location,
  isSubmitting,
  errorMessage,
  onSave,
  onClose,
}: LocationFormDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [name, setName] = useState(location?.name ?? '')
  const [address, setAddress] = useState(location?.address ?? '')

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSave({ name, address })
  }

  const isEditing = Boolean(location)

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
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-lg font-bold text-[#214c48]">
            {isEditing ? 'Editar sede' : 'Nueva sede'}
          </h2>
          <p className="mt-1 text-xs text-[#7b928e]">
            {isEditing
              ? `Modifica los datos de la sede «${location?.name}».`
              : 'Registra una nueva sede para asociar clientes.'}
          </p>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Cerrar formulario de sede"
          className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <label className="block text-xs font-semibold text-[#52716d]">
          Nombre de la sede
          <input
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Sede Vedado"
            className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
          />
        </label>

        <label className="block text-xs font-semibold text-[#52716d]">
          Dirección física
          <textarea
            required
            rows={3}
            maxLength={200}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Calle, número, entrecalles o municipio..."
            className="mt-2 w-full resize-none rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
          />
        </label>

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
                : 'Crear sede'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default LocationFormDialog