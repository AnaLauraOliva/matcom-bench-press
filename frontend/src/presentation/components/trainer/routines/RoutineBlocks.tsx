import { formatDuration, type RoutineStructureBlock } from '../../../../domain/entities/Routine'

const INTENSITY_STYLES: Record<string, string> = {
  Bajo: 'bg-[#edf7f5] text-[#39716b]',
  Medio: 'bg-amber-50 text-amber-700',
  Alto: 'bg-rose-50 text-rose-700',
}

/** Muestra un bloque y, de forma recursiva, los bloques que contiene. */
function StructureBlock({ block }: { block: RoutineStructureBlock }) {
  const duration = formatDuration(block.duration)
  const details = [
    duration != null ? `Duración: ${duration}` : null,
    block.repetitions != null ? `Repeticiones: ${block.repetitions}` : null,
    block.rest != null ? `Descanso: ${block.rest}` : null,
  ].filter((detail): detail is string => detail !== null)

  return (
    <div className="rounded-lg border border-[#dce8e7] bg-white px-3.5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#315652]">{block.type}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#91a29f]">
          Bloque {block.order}
        </span>
      </div>

      {details.length > 0 && (
        <p className="mt-1 text-xs text-[#91a29f]">{details.join(' · ')}</p>
      )}

      {block.exercises.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {block.exercises.map((exercise) => {
            const exerciseTime = formatDuration(exercise.time)

            return (
              <li key={exercise.order} className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52716d]">
                <span>
                  {exercise.exerciseName ?? `Ejercicio ${exercise.exerciseId}`}
                  {exercise.sets != null && exercise.repetitions != null && (
                    <span className="text-[#91a29f]"> · {exercise.sets}×{exercise.repetitions}</span>
                  )}
                  {exerciseTime != null && <span className="text-[#91a29f]"> · {exerciseTime}</span>}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${INTENSITY_STYLES[exercise.intensity]}`}>
                  {exercise.intensity}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {block.blocks.length > 0 && (
        <div className="mt-3 space-y-2 border-l-2 border-[#e3ecea] pl-3">
          {block.blocks.map((nested) => (
            <StructureBlock key={`${nested.order}-${nested.type}`} block={nested} />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Lista recursiva de bloques estructurales, compartida por la vista de una
 * rutina guardada y por la previsualización de una rutina generada.
 */
function RoutineBlocks({ blocks }: { blocks: RoutineStructureBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((block) => (
        <StructureBlock key={`${block.order}-${block.type}`} block={block} />
      ))}
    </div>
  )
}

export default RoutineBlocks
