import { FileDown } from 'lucide-react'

type ExportPdfButtonProps = {
  /** Texto visible del botón. */
  label?: string
  /** Título temporal del documento para sugerir un nombre al guardar el PDF. */
  documentTitle?: string
  /** Clases adicionales opcionales. */
  className?: string
}

/**
 * Botón reutilizable para exportar la vista actual a PDF mediante impresión nativa.
 * Se oculta automáticamente en la salida impresa (`print:hidden`).
 */
function ExportPdfButton({
  label = 'Exportar a PDF',
  documentTitle,
  className = '',
}: ExportPdfButtonProps) {
  const handlePrint = () => {
    const previousTitle = document.title
    if (documentTitle) {
      document.title = documentTitle
    }

    try {
      window.print()
    } finally {
      document.title = previousTitle
    }
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      className={`inline-flex items-center gap-2 rounded-xl border border-[#cde0dd] bg-[#eaf5f3] px-4 py-2.5 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8] print:hidden ${className}`}
    >
      <FileDown size={15} />
      <span>{label}</span>
    </button>
  )
}

export default ExportPdfButton