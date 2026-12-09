import { useId } from 'react'
import { X } from 'lucide-react'

/** Propiedades del modal de lectura de una descripción. */
type DescriptionDialogProps = {
  title: string
  subtitle: string
  description: string
  onClose: () => void
}

/**
 * Modal de solo lectura para mostrar el texto completo de una descripción.
 *
 * Se cierra al pulsar el fondo o cualquiera de sus botones de cierre.
 */
function DescriptionDialog({ title, subtitle, description, onClose }: DescriptionDialogProps) {
  const titleId = useId()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-[#214c48]">
              {title}
            </h3>
            <p className="mt-1 text-xs text-[#91a29f]">{subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar descripción"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-[#f8fbfa] p-4">
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-[#52716d]">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d]"
        >
          Cerrar
        </button>
      </section>
    </div>
  )
}

export default DescriptionDialog
