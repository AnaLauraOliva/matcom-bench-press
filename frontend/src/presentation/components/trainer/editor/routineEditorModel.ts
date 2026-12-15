import type {
  ManualRoutineBlock,
  ManualRoutineBlockExercise,
} from '../../../../application/ports/RoutineRepository'
import type {
  RoutineBlockType,
  RoutineStructureBlock,
} from '../../../../domain/entities/Routine'

/** Ejercicio editable dentro de un bloque de rutina. */
export type EditableExercise = {
  id: string
  exerciseId: number
  sets: string
  repetitions: string
  time: string
}

/** Bloque editable de una rutina; puede anidar otros bloques. */
export type EditableBlock = {
  id: string
  type: RoutineBlockType
  duration: string
  repetitions: string
  rest: string
  exercises: EditableExercise[]
  blocks: EditableBlock[]
}

/** Convierte un valor de texto en entero o `null` si no es un número válido. */
export function parseNullableInt(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

/** Convierte un bloque de la estructura del backend al modelo editable. */
export function toEditableBlock(block: RoutineStructureBlock): EditableBlock {
  return {
    id: crypto.randomUUID(),
    type: block.type,
    duration: String(block.duration ?? ''),
    repetitions: String(block.repetitions ?? ''),
    rest: String(block.rest ?? ''),
    exercises: block.exercises.map((exercise) => ({
      id: crypto.randomUUID(),
      exerciseId: exercise.exerciseId,
      sets: String(exercise.sets ?? ''),
      repetitions: String(exercise.repetitions ?? ''),
      time: String(exercise.time ?? ''),
    })),
    blocks: block.blocks.map(toEditableBlock),
  }
}

/** Crea un bloque editable vacío del tipo indicado. */
export function newEditableBlock(type: RoutineBlockType): EditableBlock {
  return {
    id: crypto.randomUUID(),
    type,
    duration: '',
    repetitions: '',
    rest: '',
    exercises: [],
    blocks: [],
  }
}

/** Convierte un bloque editable a la forma que espera el backend. */
export function toBackendBlock(
  block: EditableBlock,
  index: number,
): ManualRoutineBlock {
  return {
    type: block.type,
    order: index + 1,
    duration: parseNullableInt(block.duration),
    repetitions: parseNullableInt(block.repetitions),
    rest: parseNullableInt(block.rest),
    exercises: block.exercises.map(
      (exercise, exerciseIndex): ManualRoutineBlockExercise => ({
        exerciseId: exercise.exerciseId,
        order: exerciseIndex + 1,
        sets: parseNullableInt(exercise.sets),
        repetitions: parseNullableInt(exercise.repetitions),
        time: parseNullableInt(exercise.time),
      }),
    ),
    blocks: block.blocks.map((nested, nestedIndex) =>
      toBackendBlock(nested, nestedIndex),
    ),
  }
}

/** Recolecta los ids de ejercicio únicos de todos los bloques. */
export function collectExerciseIds(blocks: readonly EditableBlock[]): number[] {
  const ids = new Set<number>()
  const walk = (items: readonly EditableBlock[]) => {
    for (const block of items) {
      for (const exercise of block.exercises) ids.add(exercise.exerciseId)
      walk(block.blocks)
    }
  }
  walk(blocks)
  return [...ids]
}
