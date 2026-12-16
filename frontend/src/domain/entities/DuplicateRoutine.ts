import type { RoutineStructure, RoutineStructureBlock, RoutineSummary } from './Routine'

/** Grupo de rutinas que representan la misma rutina repetida. */
export type DuplicateRoutineGroup = {
  name: string
  programNames: string[]
  exerciseIds: number[]
  routines: RoutineSummary[]
}

/** Recoge los identificadores de ejercicio de todos los bloques, incluidos los anidados. */
function collectExerciseIds(
  blocks: readonly RoutineStructureBlock[],
  target: Set<number>,
): void {
  for (const block of blocks) {
    for (const exercise of block.exercises) {
      target.add(exercise.exerciseId)
    }
    collectExerciseIds(block.blocks, target)
  }
}

/** Clave estable que identifica rutinas equivalentes. */
function signatureOf(
  routine: RoutineSummary,
  exerciseIds: readonly number[],
): string {
  return JSON.stringify([
    routine.name.trim().toLocaleLowerCase('es'),
    [...routine.programNames]
      .map((name) => name.trim().toLocaleLowerCase('es'))
      .sort((left, right) => left.localeCompare(right, 'es')),
    [...exerciseIds].sort((left, right) => left - right),
  ])
}

/**
 * Agrupa las rutinas con el mismo nombre, programas y conjunto de ejercicios.
 *
 * La estructura se compara por identificadores de ejercicio (no por orden ni
 * por series) para detectar duplicados aunque difiera la distribución en
 * bloques. Las rutinas sin estructura o marcadas como creadas forzadamente
 * (`force: true`) no se agrupan como duplicadas.
 */
export function findDuplicateRoutineGroups(
  routines: readonly RoutineSummary[],
  structures: ReadonlyMap<number, RoutineStructure>,
): DuplicateRoutineGroup[] {
  const groups = new Map<string, DuplicateRoutineGroup>()

  for (const routine of routines) {
    if (routine.force) continue

    const structure = structures.get(routine.id)
    if (!structure?.hasStructure) continue

    const exerciseIds = new Set<number>()
    collectExerciseIds(structure.blocks, exerciseIds)

    const key = signatureOf(routine, [...exerciseIds])
    const existing = groups.get(key)

    if (existing) {
      existing.routines.push(routine)
    } else {
      groups.set(key, {
        name: routine.name,
        programNames: [...routine.programNames],
        exerciseIds: [...exerciseIds].sort((left, right) => left - right),
        routines: [routine],
      })
    }
  }

  return [...groups.values()]
    .filter((group) => group.routines.length > 1)
    .map((group) => ({
      ...group,
      routines: [...group.routines].sort((left, right) =>
        right.date.localeCompare(left.date),
      ),
    }))
    .sort((left, right) => left.name.localeCompare(right.name, 'es'))
}