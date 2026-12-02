import type { ReactNode } from 'react'
import { Flame, PauseCircle, Repeat, Layers } from 'lucide-react'

import type {
  ClientRoutineBlock,
  ClientRoutineBlockExercise,
} from '../../../domain/entities/ClientTraining'
import type { Exercise } from '../../../domain/entities/Exercise'
import type { RoutineBlockKind } from '../../../domain/entities/GeneratedRoutine'

/** Contrato de estrategia visual y de formato para cada tipo de bloque. */
export type RoutineBlockStrategy = {
  label: string
  badgeClass: string
  borderClass: string
  renderIcon: () => ReactNode
  formatHeaderMeta: (block: ClientRoutineBlock) => string
  formatExercisePrescription: (entry: ClientRoutineBlockExercise) => string
}

/** Formatea segundos a una lectura amigable para el entrenamiento. */
function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds} seg`
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return remaining > 0 ? `${minutes} min ${remaining} s` : `${minutes} min`
}

/** Formatea la prescripción estándar de series/repeticiones/tiempo/descanso. */
function formatStandardPrescription(entry: ClientRoutineBlockExercise): string {
  const parts: string[] = []
  if (entry.sets) parts.push(`${entry.sets} series`)
  if (entry.repetitions) parts.push(`${entry.repetitions} rep.`)
  if (entry.durationSeconds) parts.push(formatSeconds(entry.durationSeconds))
  if (entry.restSeconds) parts.push(`Descanso ${formatSeconds(entry.restSeconds)}`)
  return parts.join(' · ') || 'Ejecución libre'
}

/**
 * Registro de estrategias por tipo de bloque (patrón Strategy + OCP).
 * Evita condicionales complejos y permite extender nuevos tipos de bloque sin
 * alterar el componente de renderizado.
 */
export const ROUTINE_BLOCK_STRATEGIES: Record<
  RoutineBlockKind,
  RoutineBlockStrategy
> = {
  CALIENTAMIENTO: {
    label: 'Calentamiento',
    badgeClass: 'bg-amber-50 text-amber-700',
    borderClass: 'border-amber-200/70',
    renderIcon: () => <Flame size={16} className="text-amber-600" />,
    formatHeaderMeta: (block) =>
      block.restSeconds
        ? `Transición ${formatSeconds(block.restSeconds)}`
        : 'Activación progresiva',
    formatExercisePrescription: formatStandardPrescription,
  },
  CIRCUITO: {
    label: 'Circuito',
    badgeClass: 'bg-[#e8f4f2] text-[#00645d]',
    borderClass: 'border-[#b9ded9]',
    renderIcon: () => <Repeat size={16} className="text-[#008d82]" />,
    formatHeaderMeta: (block) => {
      const parts: string[] = []
      if (block.rounds) parts.push(`${block.rounds} rondas`)
      if (block.restSeconds) {
        parts.push(`Descanso entre rondas: ${formatSeconds(block.restSeconds)}`)
      }
      return parts.join(' · ') || 'Secuencia continua'
    },
    formatExercisePrescription: formatStandardPrescription,
  },
  SERIES: {
    label: 'Series',
    badgeClass: 'bg-[#edf7f5] text-[#176b60]',
    borderClass: 'border-[#dce8e7]',
    renderIcon: () => <Layers size={16} className="text-[#00645d]" />,
    formatHeaderMeta: (block) =>
      `${block.exercises.length} ${block.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}`,
    formatExercisePrescription: formatStandardPrescription,
  },
  DESCANSO: {
    label: 'Descanso',
    badgeClass: 'bg-slate-100 text-slate-700',
    borderClass: 'border-slate-200',
    renderIcon: () => <PauseCircle size={16} className="text-slate-600" />,
    formatHeaderMeta: (block) =>
      block.restSeconds
        ? `Recuperación de ${formatSeconds(block.restSeconds)}`
        : 'Pausa activa',
    formatExercisePrescription: (entry) =>
      entry.durationSeconds
        ? formatSeconds(entry.durationSeconds)
        : 'Recuperación guiada',
  },
}

const INTENSITY_BADGES: Record<Exercise['intensity'], string> = {
  Bajo: 'bg-[#edf7f5] text-[#08796f]',
  Medio: 'bg-amber-50 text-amber-700',
  Alto: 'bg-rose-50 text-rose-700',
}

type RoutineBlockCardProps = {
  block: ClientRoutineBlock
  exercisesCatalog: Exercise[]
  depth?: number
}

/**
 * Renderiza un bloque de rutina y sus sub-bloques anidados aplicando la
 * estrategia correspondiente a su tipo.
 */
export function RoutineBlockCard({
  block,
  exercisesCatalog,
  depth = 0,
}: RoutineBlockCardProps) {
  const strategy = ROUTINE_BLOCK_STRATEGIES[block.kind]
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
            <h4 className="text-sm font-bold text-[#214c48]">{block.title}</h4>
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

      {block.notes && (
        <p className="mt-3 rounded-lg bg-[#f8fbfa] px-3 py-2 text-xs leading-5 text-[#52716d]">
          {block.notes}
        </p>
      )}

      {block.exercises.length > 0 && (
        <ul className="mt-3 space-y-2">
          {block.exercises.map((entry, index) => {
            const exercise = exercisesCatalog.find(
              (item) => item.id === entry.idExercise,
            )

            return (
              <li
                key={`${block.id}-${entry.idExercise}-${index}`}
                className="flex flex-col justify-between gap-2 rounded-lg border border-[#edf2f1] bg-[#fcfefe] px-3.5 py-2.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#214c48]">
                      {exercise?.name ?? `Ejercicio #${entry.idExercise}`}
                    </span>
                    {exercise && (
                      <>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${INTENSITY_BADGES[exercise.intensity]}`}
                        >
                          {exercise.intensity}
                        </span>
                        <span className="text-[11px] text-[#829693]">
                          {exercise.type}
                        </span>
                      </>
                    )}
                  </div>
                  {exercise?.description && (
                    <p className="mt-1 text-xs text-[#718783]">
                      {exercise.description}
                    </p>
                  )}
                </div>

                <span className="shrink-0 text-xs font-bold text-[#00645d]">
                  {strategy.formatExercisePrescription(entry)}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {block.subBlocks && block.subBlocks.length > 0 && (
        <div className="mt-4 space-y-3 border-l-2 border-[#b9ded9] pl-3 sm:pl-4">
          {block.subBlocks.map((subBlock) => (
            <RoutineBlockCard
              key={subBlock.id}
              block={subBlock}
              exercisesCatalog={exercisesCatalog}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}