import type { ReactNode } from 'react'
import { Flame, Layers, PauseCircle, Repeat } from 'lucide-react'

import type { ClientRoutine } from '../../../domain/entities/ClientTraining'
import {
  formatDuration,
  type RoutineBlockType,
  type RoutineIntensity,
  type RoutineStructureBlock,
  type RoutineStructureExercise,
} from '../../../domain/entities/Routine'

/** Contrato de estrategia visual y de formato por tipo de bloque (Strategy + OCP). */
export type RoutineBlockStrategy = {
  label: string
  badgeClass: string
  borderClass: string
  renderIcon: () => ReactNode
  formatHeaderMeta: (block: RoutineStructureBlock) => string
  formatPrescription: (exercise: RoutineStructureExercise) => string
}

function formatStandardPrescription(
  exercise: RoutineStructureExercise,
): string {
  const parts: string[] = []
  if (exercise.sets != null) parts.push(`${exercise.sets} series`)
  if (exercise.repetitions != null) {
    parts.push(`${exercise.repetitions} rep.`)
  }
  const timeText = formatDuration(exercise.time)
  if (timeText) parts.push(timeText)
  return parts.join(' · ') || 'Ejecución libre'
}

/**
 * Registro de estrategias por tipo de bloque de MongoDB.
 * Elimina condicionales largos y permite agregar nuevos tipos sin modificar
 * `RoutineBlockCard`.
 */
export const ROUTINE_BLOCK_STRATEGIES: Record<
  RoutineBlockType,
  RoutineBlockStrategy
> = {
  Calentamiento: {
    label: 'Calentamiento',
    badgeClass: 'bg-amber-50 text-amber-700',
    borderClass: 'border-amber-200/80',
    renderIcon: () => <Flame size={16} className="text-amber-600" />,
    formatHeaderMeta: (block) => {
      const durationText = formatDuration(block.duration)
      return durationText
        ? `Duración: ${durationText}`
        : 'Activación progresiva'
    },
    formatPrescription: formatStandardPrescription,
  },
  Circuito: {
    label: 'Circuito',
    badgeClass: 'bg-[#e8f4f2] text-[#00645d]',
    borderClass: 'border-[#b9ded9]',
    renderIcon: () => <Repeat size={16} className="text-[#008d82]" />,
    formatHeaderMeta: (block) => {
      const parts: string[] = []
      if (block.repetitions != null) parts.push(`${block.repetitions} rondas`)
      const restText = formatDuration(block.rest)
      if (restText) parts.push(`Descanso entre rondas: ${restText}`)
      return parts.join(' · ') || 'Secuencia continua'
    },
    formatPrescription: formatStandardPrescription,
  },
  Serie: {
    label: 'Serie',
    badgeClass: 'bg-[#edf7f5] text-[#176b60]',
    borderClass: 'border-[#dce8e7]',
    renderIcon: () => <Layers size={16} className="text-[#00645d]" />,
    formatHeaderMeta: (block) => {
      const parts: string[] = [
        `${block.exercises.length} ${block.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}`,
      ]
      const restText = formatDuration(block.rest)
      if (restText) parts.push(`Descanso: ${restText}`)
      return parts.join(' · ')
    },
    formatPrescription: formatStandardPrescription,
  },
  Descanso: {
    label: 'Descanso',
    badgeClass: 'bg-slate-100 text-slate-700',
    borderClass: 'border-slate-200',
    renderIcon: () => <PauseCircle size={16} className="text-slate-600" />,
    formatHeaderMeta: (block) => {
      const durationText = formatDuration(block.duration ?? block.rest)
      return durationText
        ? `Recuperación de ${durationText}`
        : 'Pausa de recuperación'
    },
    formatPrescription: formatStandardPrescription,
  },
}

const INTENSITY_BADGES: Record<RoutineIntensity, string> = {
  Bajo: 'bg-[#edf7f5] text-[#08796f]',
  Medio: 'bg-amber-50 text-amber-700',
  Alto: 'bg-rose-50 text-rose-700',
}

/** Ejercicio único extraído de la estructura de bloques para registrar sesiones. */
export type ExtractedRoutineExercise = {
  exerciseId: number
  exerciseName: string
  intensity: RoutineIntensity
}

/** Recorre recursivamente los bloques de la rutina y extrae ejercicios únicos. */
export function extractRoutineExercises(
  routine: ClientRoutine,
): ExtractedRoutineExercise[] {
  const seen = new Map<number, ExtractedRoutineExercise>()

  const visit = (blocks: readonly RoutineStructureBlock[]) => {
    for (const block of blocks) {
      for (const exercise of block.exercises) {
        if (!seen.has(exercise.exerciseId)) {
          seen.set(exercise.exerciseId, {
            exerciseId: exercise.exerciseId,
            exerciseName:
              exercise.exerciseName ?? `Ejercicio #${exercise.exerciseId}`,
            intensity: exercise.intensity,
          })
        }
      }
      if (block.blocks.length > 0) {
        visit(block.blocks)
      }
    }
  }

  visit(routine.blocks)
  return [...seen.values()]
}

type RoutineBlockCardProps = {
  block: RoutineStructureBlock
  depth?: number
}

/**
 * Renderiza un bloque estructural de MongoDB y sus sub-bloques anidados
 * aplicando la estrategia correspondiente a su `type`.
 */
export function RoutineBlockCard({
  block,
  depth = 0,
}: RoutineBlockCardProps) {
  const strategy = ROUTINE_BLOCK_STRATEGIES[block.type]
  const headerMeta = strategy.formatHeaderMeta(block)

  return (
    <div
      className={`rounded-xl border bg-white p-4 ${strategy.borderClass} ${
        depth > 0 ? 'bg-[#fbfdfd]' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-[#f4f8f7]">
            {strategy.renderIcon()}
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#214c48]">
              {strategy.label} · Bloque {block.order}
            </h4>
            {headerMeta && (
              <p className="text-xs text-[#78908d]">{headerMeta}</p>
            )}
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${strategy.badgeClass}`}
        >
          {strategy.label}
        </span>
      </div>

      {block.exercises.length > 0 && (
        <ul className="mt-3 space-y-2">
          {block.exercises.map((exercise) => (
            <li
              key={`${block.order}-${exercise.order}-${exercise.exerciseId}`}
              className="flex flex-col justify-between gap-2 rounded-lg border border-[#edf2f1] bg-[#fcfefe] px-3.5 py-2.5 sm:flex-row sm:items-center"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#214c48]">
                  {exercise.exerciseName ?? `Ejercicio #${exercise.exerciseId}`}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    INTENSITY_BADGES[exercise.intensity]
                  }`}
                >
                  {exercise.intensity}
                </span>
              </div>

              <span className="shrink-0 text-xs font-bold text-[#00645d]">
                {strategy.formatPrescription(exercise)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {block.blocks.length > 0 && (
        <div className="mt-4 space-y-3 border-l-2 border-[#b9ded9] pl-3 sm:pl-4">
          {block.blocks.map((nested) => (
            <RoutineBlockCard
              key={`${nested.order}-${nested.type}`}
              block={nested}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}