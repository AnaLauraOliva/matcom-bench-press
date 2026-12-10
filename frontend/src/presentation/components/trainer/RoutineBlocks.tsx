import { formatSeconds, type RoutineStructureBlock } from '../../../domain/entities/Routine'

const INTENSITY_STYLES: Record<string, string> = {
  Bajo: 'bg-[#edf7f5] text-[#39716b]',
  Medio: 'bg-amber-50 text-amber-700',
  Alto: 'bg-rose-50 text-rose-700',
}

/** Muestra un bloque estructural y, de forma recursiva, los bloques anidados. */
function StructureBlock({ block }: { block: RoutineStructureBlock }) {
  const details = [
    block.duration != null && block.duration > 0 ? `Duración: ${block.duration} min` : null,
    block.repetitions != null ? `Repeticiones: ${block.repetitions}` : null,
    block.rest != null && block.rest > 0 ? `Descanso: ${block.rest} min` : null,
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
            const exerciseTime = formatSeconds(exercise.time)

            return (
              <li
                key={`${exercise.order}-${exercise.exerciseId}`}
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52716d]"
              >
                <span>
                  {exercise.exerciseName ?? `Ejercicio ${exercise.exerciseId}`}
                  {exercise.sets != null && exercise.repetitions != null && (
                    <span className="text-[#91a29f]">
                      {' '}· {exercise.sets}×{exercise.repetitions}
                    </span>
                  )}
                  {exercise.sets != null && exercise.repetitions == null && (
                    <span className="text-[#91a29f]"> · {exercise.sets} series</span>
                  )}
                  {exerciseTime != null && (
                    <span className="text-[#91a29f]"> · {exerciseTime}</span>
                  )}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${INTENSITY_STYLES[exercise.intensity] ?? ''}`}
                >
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

/** Lista recursiva de bloques estructurales de una rutina. */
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
