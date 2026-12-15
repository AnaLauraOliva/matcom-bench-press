import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import type { RoutineStructure } from '../../../../domain/entities/Routine'

import RoutineBlocks from './RoutineBlocks'

/**
 * Panel bajo la tabla que muestra la estructura de la rutina seleccionada.
 *
 * Admite un `footer` con acciones para la sección de validación.
 */
function RoutineStructurePanel({
  routineName,
  structure,
  isLoading,
  error,
  onClose,
  footer,
}: {
  routineName: string
  structure: RoutineStructure | null
  isLoading: boolean
  error: boolean
  onClose: () => void
  footer?: ReactNode
}) {
  return (
    <section className="mt-6 rounded-xl border border-[#cce8e2] bg-[#f0faf7] p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-bold text-[#176b60]">Estructura de «{routineName}»</p>
          <p className="mt-1 text-xs text-[#658c85]">Bloques y ejercicios de la rutina</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estructura"
          className="rounded-lg p-2 text-[#52716d] transition hover:bg-white"
        >
          <X size={18} />
        </button>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <p className="text-sm text-[#658c85]">Cargando estructura…</p>
        ) : error ? (
          <p role="alert" className="text-sm text-rose-700">
            No se pudo cargar la estructura de la rutina. Inténtalo de nuevo.
          </p>
        ) : !structure || !structure.hasStructure || structure.blocks.length === 0 ? (
          <p className="text-sm text-[#658c85]">Esta rutina no tiene estructura registrada.</p>
        ) : (
          <RoutineBlocks blocks={structure.blocks} />
        )}
      </div>

      {footer && !isLoading && !error && (
        <div className="mt-4 border-t border-[#d6ebe6] pt-4">{footer}</div>
      )}
    </section>
  )
}

export default RoutineStructurePanel
