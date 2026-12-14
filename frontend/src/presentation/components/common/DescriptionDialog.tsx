import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/** Propiedades del modal de lectura de una descripción. */
type DescriptionDialogProps = {
  title: string
  subtitle: string
  /** Texto simple; se ignora cuando se pasan `children`. */
  description?: string
  /** Contenido enriquecido, por ejemplo una lista de grupos musculares. */
  children?: ReactNode
  closeLabel?: string
  onClose: () => void
}

/**
 * Modal de solo lectura para mostrar el texto completo de una descripción o
 * un contenido propio, como un listado.
 *
 * Usa un `<dialog>` nativo, que retiene el foco, bloquea el fondo y se cierra
 * con Escape, los botones de cierre o un clic fuera del contenido.
 */
function DescriptionDialog({
  title,
  subtitle,
  description,
  children,
  closeLabel = 'Cerrar descripción',
  onClose,
}: DescriptionDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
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
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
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
          onClick={close}
          aria-label={closeLabel}
          className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
        >
          <X size={20} />
        </button>
      </div>

      <div className="mt-5 rounded-xl bg-[#f8fbfa] p-4">
        {children ?? (
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-[#52716d]">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={close}
        className="mt-5 w-full rounded-lg bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d]"
      >
        Cerrar
      </button>
    </dialog>
  )
}

export default DescriptionDialog
