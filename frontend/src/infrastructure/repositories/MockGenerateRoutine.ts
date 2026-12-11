import type { GenerateRoutinePort } from '../../application/ports/GenerateRoutinePort'
import type {
  GenerateRoutineRequest,
  GeneratedRoutine,
  GeneratedRoutineBlock,
} from '../../domain/entities/GeneratedRoutine'
import type { RoutineStructureExercise } from '../../domain/entities/Routine'
import type { Exercise, ExerciseType, IntensityLevel } from '../../domain/entities/Exercise'
import type { RoutineStructureExercise } from '../../domain/entities/Routine'

/** Repeticiones sugeridas por intensidad en el mock. */
const REPETITIONS: Record<IntensityLevel, number> = {
  Bajo: 14,
  Medio: 10,
  Alto: 6,
}

const CARDIO_SECONDS: Record<IntensityLevel, number> = {
  Bajo: 30,
  Medio: 45,
  Alto: 60,
}

const CIRCUIT_ROUNDS: Record<IntensityLevel, number> = {
  Bajo: 2,
  Medio: 3,
  Alto: 4,
}

/**
 * Genera una rutina en memoria a partir de los parámetros de creación.
 *
 * El mock distribuye los ejercicios seleccionados respetando la proporción
 * de ejercicios por tipo y devuelve la estructura que MongoDB guarda para una
 * rutina: calentamiento, bloque principal (serie o circuitos anidados) y
 * descanso, con la misma forma que muestra la sección de Rutinas.
 */
export class MockGenerateRoutine implements GenerateRoutinePort {
  async generate(request: GenerateRoutineRequest): Promise<GeneratedRoutine> {
    const preferred = deduplicate(request.exercises)
    const bank = deduplicate([
      ...preferred,
      ...(request.availableExercises ?? []),
    ])

    if (preferred.length > request.exerciseCount) {
      throw new Error(
        `La cantidad de ejercicios (${request.exerciseCount}) no puede ser menor que los ejercicios seleccionados (${preferred.length}).`,
      )
    }

    if (bank.length === 0) {
      throw new Error('No hay ejercicios disponibles en el banco para generar la rutina.')
    }

    const targetCount = Math.max(1, Math.min(request.exerciseCount, bank.length))
    const quotas = allocateQuotas(targetCount, request.typeProportions)
    const targetMuscles = new Set(request.muscleGroupIds)

    const selected: { exercise: Exercise; assignedType: ExerciseType }[] = []
    const chosenIds = new Set<number>()
    const coveredMuscles = new Map<number, number>()

    const record = (exercise: Exercise, assignedType: ExerciseType) => {
      chosenIds.add(exercise.id)
      if (quotas[assignedType] > 0) quotas[assignedType] -= 1
      for (const g of exercise.muscleGroups) {
        coveredMuscles.set(g.id, (coveredMuscles.get(g.id) ?? 0) + 1)
      }
      selected.push({ exercise, assignedType })
    }

    for (const exercise of preferred) {
      if (selected.length >= targetCount) break
      const matchingType = exercise.types.find((t) => quotas[t] > 0) ?? exercise.types[0] ?? 'Fuerza'
      record(exercise, matchingType)
    }

    for (const type of EXERCISE_TYPES) {
      const share = Math.round(count * proportions[type])
      for (const exercise of request.exercises.filter((item) => item.types.includes(type))) {
        if (selected.length >= share) break
        add(exercise)
      }
    }

    while (selected.length < targetCount) {
      const candidate = pickBest(bank, chosenIds, null, request.intensity, targetMuscles, coveredMuscles)
      if (!candidate) break
      const matchingType = candidate.types.find((t) => quotas[t] > 0) ?? candidate.types[0] ?? 'Fuerza'
      record(candidate, matchingType)
    }

    const names = request.programs.map((program) => program.name)
    const requestedName = request.name?.trim()

    return {
      name: requestedName || (names.length > 0 ? `Rutina · ${names.join(', ')}` : 'Rutina generada'),
      program: names.join(', '),
      exercises: selected.map((s) => s.exercise),
      blocks: buildBlocks(selected, request.intensity),
    }
  }
}

function deduplicate(items: Exercise[]): Exercise[] {
  const seen = new Set<number>()
  const result: Exercise[] = []
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      result.push(item)
    }
  }
  return result
}

  /** Convierte ejercicios a la forma que tienen dentro de un bloque en MongoDB. */
  private toBlockExercises(exercises: Exercise[]): RoutineStructureExercise[] {
    return exercises.map((exercise, index) => ({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      order: index + 1,
      sets: 3,
      repetitions: REPETITIONS[exercise.intensity],
      time: null,
      intensity: exercise.intensity,
    }))
  }

  /**
   * Arma la estructura con la misma forma que se guarda en MongoDB:
   * calentamiento, serie o circuito principal y descanso final.
   *
   * Con más de dos ejercicios principales, el bloque principal es un circuito
   * que anida circuitos de dos ejercicios, igual que las rutinas del seed.
   */
  private buildBlocks(selected: Exercise[]): GeneratedRoutineBlock[] {
    const warmup = selected.length > 1 ? selected.slice(0, 1) : []
    const main = selected.slice(warmup.length)
    const blocks: GeneratedRoutineBlock[] = []

    if (warmup.length > 0) {
      blocks.push({
        type: 'Calentamiento',
        order: 1,
        duration: 5,
        repetitions: null,
        rest: null,
        exercises: warmup.map((exercise) => ({
          exerciseId: exercise.id,
          exerciseName: exercise.name,
          order: 1,
          sets: null,
          repetitions: null,
          time: 5,
          intensity: 'Bajo',
        })),
        blocks: [],
      })
    }

    if (main.length > 0) {
      const mainOrder = blocks.length + 1

      if (main.length <= 2) {
        blocks.push({
          type: 'Serie',
          order: mainOrder,
          duration: null,
          repetitions: null,
          rest: 1,
          exercises: this.toBlockExercises(main),
          blocks: [],
        })
      } else {
        const nested: GeneratedRoutineBlock[] = []
        for (let index = 0; index < main.length; index += 2) {
          nested.push({
            type: 'Circuito',
            order: nested.length + 1,
            duration: null,
            repetitions: 3,
            rest: 1,
            exercises: this.toBlockExercises(main.slice(index, index + 2)),
            blocks: [],
          })
        }

        blocks.push({
          type: 'Circuito',
          order: mainOrder,
          duration: null,
          repetitions: 3,
          rest: null,
          exercises: [],
          blocks: nested,
        })
      }

      blocks.push({
        type: 'Descanso',
        order: blocks.length + 1,
        duration: 3,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      })
    }
  }
  return best
}

function buildBlocks(
  selected: { exercise: Exercise; assignedType: ExerciseType }[],
  targetIntensity: IntensityLevel,
): GeneratedRoutineBlock[] {
  const warmupCount = selected.length <= 1 ? 0 : selected.length >= 5 ? 2 : 1
  const rankedWarmup = [...selected].sort((a, b) => {
    const prio = (s: { exercise: Exercise; assignedType: ExerciseType }) =>
      s.assignedType === 'Flexibilidad' ? 0 : s.assignedType === 'Cardio' ? 1 : s.exercise.intensity === 'Bajo' ? 2 : 3
    return prio(a) - prio(b)
  })
  const warmupIds = new Set(rankedWarmup.slice(0, warmupCount).map((s) => s.exercise.id))
  const warmup = selected.filter((s) => warmupIds.has(s.exercise.id))
  const main = selected.filter((s) => !warmupIds.has(s.exercise.id))

    return blocks
  }

  const strength = main.filter((s) => s.assignedType === 'Fuerza')
  const cardio = main.filter((s) => s.assignedType === 'Cardio')
  const flexibility = main.filter((s) => s.assignedType === 'Flexibilidad')

  if (strength.length > 0) {
    blocks.push({
      type: 'Serie',
      order: blocks.length + 1,
      duration: null,
      repetitions: null,
      rest: targetIntensity === 'Bajo' ? 1 : 2,
      exercises: strength.map((s, idx) => ({
        exerciseId: s.exercise.id,
        exerciseName: s.exercise.name,
        order: idx + 1,
        sets: STRENGTH_PRESCRIPTION[s.exercise.intensity].sets,
        repetitions: STRENGTH_PRESCRIPTION[s.exercise.intensity].repetitions,
        time: null,
        intensity: s.exercise.intensity,
      })),
      blocks: [],
    })
  }

  if (cardio.length > 0) {
    blocks.push({
      type: 'Circuito',
      order: blocks.length + 1,
      duration: null,
      repetitions: CIRCUIT_ROUNDS[targetIntensity],
      rest: 1,
      exercises: cardio.map((s, idx) => ({
        exerciseId: s.exercise.id,
        exerciseName: s.exercise.name,
        order: idx + 1,
        sets: null,
        repetitions: null,
        time: CARDIO_SECONDS[s.exercise.intensity],
        intensity: s.exercise.intensity,
      })),
      blocks: [],
    })
  }

  if (flexibility.length > 0) {
    blocks.push({
      type: 'Serie',
      order: blocks.length + 1,
      duration: null,
      repetitions: null,
      rest: 1,
      exercises: flexibility.map((s, idx) => ({
        exerciseId: s.exercise.id,
        exerciseName: s.exercise.name,
        order: idx + 1,
        sets: 3,
        repetitions: null,
        time: s.exercise.intensity === 'Alto' ? 45 : 30,
        intensity: s.exercise.intensity,
      })),
      blocks: [],
    })
  }

  if (blocks.length >= 2) {
    blocks.push({
      type: 'Descanso',
      order: blocks.length + 1,
      duration: 3,
      repetitions: null,
      rest: null,
      exercises: [],
      blocks: [],
    })
  }

  return blocks
}
