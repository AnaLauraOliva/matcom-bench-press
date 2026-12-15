import type { GeneratedRoutine } from '../../../../domain/entities/GeneratedRoutine'

import RoutineBlocks from '../routines/RoutineBlocks'

/**
 * Muestra la rutina generada con la misma estructura de bloques que la
 * sección de Rutinas.
 */
function GeneratedRoutinePanel({ routine }: { routine: GeneratedRoutine }) {
  return (
    <div role="status" className="rounded-xl border border-[#cce8e2] bg-[#f0faf7] p-4">
      <p className="font-bold text-[#176b60]">{routine.name}</p>
      <p className="mt-1 text-xs text-[#658c85]">Programa: {routine.program || 'personalizada'}</p>
      <div className="mt-3">
        {routine.blocks.length > 0 ? (
          <RoutineBlocks blocks={routine.blocks} />
        ) : (
          <p className="text-sm text-[#658c85]">La rutina no tiene estructura.</p>
        )}
      </div>
    </div>
  )
}

export default GeneratedRoutinePanel
