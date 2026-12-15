import { useEffect, useRef } from 'react'

import type { RoutineStructure } from '../../../../domain/entities/Routine'

import RoutineStructurePanel from './RoutineStructurePanel'

/**
 * Muestra la estructura de una rutina en un diálogo modal nativo.
 *
 * El `<dialog>` aporta foco contenido y capa superior. El cierre por botón,
 * fondo o Escape cierra el diálogo y notifica a `onClose`.
 */
function RoutineStructureDialog({
  routineName,
  structure,
  isLoading,
  error,
  onClose,
}: {
  routineName: string
  structure: RoutineStructure | null
  isLoading: boolean
  error: boolean
  onClose: () => void
}) {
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
      aria-label={`Estructura de la rutina «${routineName}»`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="scroll-area m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/40"
    >
      <RoutineStructurePanel
        routineName={routineName}
        structure={structure}
        isLoading={isLoading}
        error={error}
        onClose={close}
      />
    </dialog>
  )
}

export default RoutineStructureDialog
