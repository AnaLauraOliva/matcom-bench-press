import { useId } from 'react'

type ConfirmDialogProps = {
  title: string
  message: string
  confirmLabel: string
  confirmTone?: 'primary' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Modal de confirmación para acciones que no se pueden deshacer.
 *
 * Se cierra al pulsar el fondo o el botón de cancelar.
 */
function ConfirmDialog({
  title,
  message,
  confirmLabel,
  confirmTone = 'primary',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()

  const confirmStyles =
    confirmTone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700'
      : 'bg-[#004c4c] hover:bg-[#00645d]'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h3 id={titleId} className="text-lg font-bold text-[#214c48]">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-[#52716d]">{message}</p>
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
          Esta decisión no se puede deshacer.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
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
      </section>
    </div>
  )
}

export default ConfirmDialog
