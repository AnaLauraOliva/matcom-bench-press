import { useState } from 'react'
import { FileDown } from 'lucide-react'

type ExportPdfButtonProps = {
  /** Texto visible del botón. */
  label?: string
  /** Título temporal del documento para sugerir un nombre al guardar el PDF. */
  documentTitle?: string
  /** Descarga asíncrona desde el backend; si se omite usa `window.print()`. */
  onExport?: () => Promise<void>
  /** Clases adicionales opcionales. */
  className?: string
}

/**
 * Botón reutilizable para exportar a PDF.
 *
 * Si recibe `onExport`, ejecuta la descarga directa desde el backend con
 * indicador de carga y manejo de errores; si no, utiliza `window.print()`.
 * Se oculta automáticamente en la salida impresa (`print:hidden`).
 */
function ExportPdfButton({
  label = 'Exportar a PDF',
  documentTitle,
  onExport,
  className = '',
}: ExportPdfButtonProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const handleClick = async () => {
    if (!onExport) {
      const previousTitle = document.title
      if (documentTitle) {
        document.title = documentTitle
      }

      try {
        window.print()
      } finally {
        document.title = previousTitle
      }
      return
    }

    if (isExporting) return
    setIsExporting(true)
    setExportError(null)

    try {
      await onExport()
    } catch (error) {
      setExportError(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo exportar el PDF.',
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1 print:hidden">
      <button
        type="button"
        disabled={isExporting}
        onClick={() => void handleClick()}
        className={`inline-flex items-center gap-2 rounded-xl border border-[#cde0dd] bg-[#eaf5f3] px-4 py-2.5 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        <FileDown size={15} />
        <span>{isExporting ? 'Generando PDF…' : label}</span>
      </button>

      {exportError && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {exportError}
        </p>
      )}
    </div>
  )
}

export default ExportPdfButton