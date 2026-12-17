import type { Exercise } from './Exercise'

/** Motivo por el que un grupo de ejercicios se considera duplicado. */
export type DuplicateExerciseMatch =
  | 'name'
  | 'description'
  | 'name-and-description'
  | 'unique'

/** Grupo de ejercicios que representan el mismo registro repetido. */
export type DuplicateExerciseGroup = {
  name: string
  description: string
  matchedBy: DuplicateExerciseMatch
  /** Ordenados por id: el primero se conserva como referencia. */
  exercises: Exercise[]
}

/** Normaliza texto para comparar sin depender de mayúsculas, tildes ni espacios. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es')
}

function buildExerciseGroups(
  exercises: readonly Exercise[],
  includeUnique: boolean,
): DuplicateExerciseGroup[] {
  const parent = exercises.map((_, index) => index)

  const find = (index: number): number => {
    if (parent[index] !== index) parent[index] = find(parent[index])
    return parent[index]
  }

  const union = (left: number, right: number) => {
    const leftRoot = find(left)
    const rightRoot = find(right)
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot
  }

  const owners = new Map<string, number>()

  exercises.forEach((exercise, index) => {
    const keys = [
      `name:${normalize(exercise.name)}`,
      `description:${normalize(exercise.description)}`,
    ]

    for (const key of keys) {
      const owner = owners.get(key)
      if (owner === undefined) owners.set(key, index)
      else union(owner, index)
    }
  })

  const grouped = new Map<number, Exercise[]>()

  exercises.forEach((exercise, index) => {
    const root = find(index)
    const group = grouped.get(root)
    if (group) group.push(exercise)
    else grouped.set(root, [exercise])
  })

  return [...grouped.values()]
    .filter((group) => includeUnique || group.length > 1)
    .map((group) => {
      const sorted = [...group].sort((left, right) => left.id - right.id)
      const names = new Set(sorted.map((exercise) => normalize(exercise.name)))
      const descriptions = new Set(
        sorted.map((exercise) => normalize(exercise.description)),
      )

      const matchedBy: DuplicateExerciseMatch =
        sorted.length === 1
          ? 'unique'
          : names.size === 1 && descriptions.size === 1
            ? 'name-and-description'
            : names.size === 1
              ? 'name'
              : 'description'

      return {
        name: sorted[0].name,
        description: sorted[0].description,
        matchedBy,
        exercises: sorted,
      }
    })
    .sort((left, right) => left.name.localeCompare(right.name, 'es'))
}

/**
 * Agrupa los ejercicios que comparten nombre o descripción.
 *
 * Se usa un conjunto disjunto para que un ejercicio que coincide por nombre con
 * uno y por descripción con otro termine en el mismo grupo. El backend declara
 * ambos campos como únicos, por lo que cualquier coincidencia es un duplicado.
 */
export function findDuplicateExerciseGroups(
  exercises: readonly Exercise[],
): DuplicateExerciseGroup[] {
  return buildExerciseGroups(exercises, false)
}

/**
 * Agrupa todo el banco: los duplicados comparten grupo y los ejercicios sin
 * coincidencias quedan en un grupo propio marcado como `unique`.
 */
export function findExerciseBankGroups(
  exercises: readonly Exercise[],
): DuplicateExerciseGroup[] {
  return buildExerciseGroups(exercises, true)
}

/** Etiqueta legible del motivo de duplicidad. */
export function describeDuplicateMatch(match: DuplicateExerciseMatch): string {
  switch (match) {
    case 'name':
      return 'Mismo nombre'
    case 'description':
      return 'Misma descripción'
    case 'name-and-description':
      return 'Mismo nombre y descripción'
    case 'unique':
      return 'Sin duplicados'
  }
}
