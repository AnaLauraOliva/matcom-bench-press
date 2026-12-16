import { useEffect, useId, useRef } from 'react'

type ConfirmDialogProps = {
  title: string
  message: string
  confirmLabel: string
  confirmTone?: 'primary' | 'danger'
  /** Error de la última intentativa, visible sin cerrar el diálogo. */
  errorMessage?: string | null
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Modal de confirmación para acciones que no se pueden deshacer.
 *
 * Usa un `<dialog>` nativo, que retiene el foco, bloquea el fondo y se cierra
 * con Escape, el botón de cancelar o un clic fuera del contenido.
 */
function ConfirmDialog({
  title,
  message,
  confirmLabel,
  confirmTone = 'primary',
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const cancel = () => {
    dialogRef.current?.close()
    onCancel()
  }

  const confirmStyles =
    confirmTone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700'
      : 'bg-[#004c4c] hover:bg-[#00645d]'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          cancel()
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancel()
      }}
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
    >
      <h3 id={titleId} className="text-lg font-bold text-[#214c48]">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-[#52716d]">{message}</p>
      {errorMessage && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {errorMessage}
        </p>
      )}
      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
        Esta decisión no se puede deshacer.
      </p>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={cancel}
          className="rounded-lg border border-[#dce8e7] px-4 py-2.5 text-sm font-semibold text-[#52716d] transition hover:bg-[#f7faf9]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-lg px-4 py-2.5 text-sm font-bold text-white transition ${confirmStyles}`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
