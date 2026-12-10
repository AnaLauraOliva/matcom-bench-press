import type { GenerateRoutinePort } from '../../application/ports/GenerateRoutinePort'
import type {
  GenerateRoutineRequest,
  GeneratedRoutine,
  GeneratedRoutineBlock,
} from '../../domain/entities/GeneratedRoutine'
import type { Exercise, ExerciseType, IntensityLevel } from '../../domain/entities/Exercise'
import type { RoutineStructureExercise } from '../../domain/entities/Routine'

const EXERCISE_TYPES: ExerciseType[] = ['Fuerza', 'Cardio', 'Flexibilidad']

const INTENSITY_RANK: Record<IntensityLevel, number> = {
  Bajo: 0,
  Medio: 1,
  Alto: 2,
}

const STRENGTH_PRESCRIPTION: Record<IntensityLevel, { sets: number; repetitions: number }> = {
  Bajo: { sets: 3, repetitions: 12 },
  Medio: { sets: 3, repetitions: 10 },
  Alto: { sets: 4, repetitions: 8 },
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
 * Genera una rutina en memoria respetando proporciones, grupos musculares e intensidad.
 * Funciona tanto si el entrenador marcó ejercicios como si no marcó ninguno.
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
      while (quotas[type] > 0 && selected.length < targetCount) {
        const candidate = pickBest(bank, chosenIds, type, request.intensity, targetMuscles, coveredMuscles)
        if (!candidate) break
        record(candidate, type)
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

function allocateQuotas(total: number, input: Record<ExerciseType, number>): Record<ExerciseType, number> {
  const sum = EXERCISE_TYPES.reduce((acc, type) => acc + Math.max(0, input[type] ?? 0), 0)
  const quotas: Record<ExerciseType, number> = { Fuerza: 0, Cardio: 0, Flexibilidad: 0 }
  if (sum <= 0) {
    quotas.Fuerza = total
    return quotas
  }

  const remainders = EXERCISE_TYPES.map((type) => {
    const exact = (Math.max(0, input[type] ?? 0) / sum) * total
    const base = Math.floor(exact)
    quotas[type] = base
    return { type, remainder: exact - base }
  }).sort((a, b) => b.remainder - a.remainder)

  let left = total - EXERCISE_TYPES.reduce((acc, t) => acc + quotas[t], 0)
  for (const item of remainders) {
    if (left <= 0) break
    quotas[item.type] += 1
    left -= 1
  }
  return quotas
}

function pickBest(
  pool: Exercise[],
  chosenIds: Set<number>,
  requiredType: ExerciseType | null,
  targetIntensity: IntensityLevel,
  targetMuscles: Set<number>,
  coveredMuscles: Map<number, number>,
): Exercise | null {
  let best: Exercise | null = null
  let bestScore = -Infinity

  for (const candidate of pool) {
    if (chosenIds.has(candidate.id)) continue
    if (requiredType && !candidate.types.includes(requiredType)) continue

    const dist = Math.abs(INTENSITY_RANK[candidate.intensity] - INTENSITY_RANK[targetIntensity])
    const intensityScore = dist === 0 ? 30 : dist === 1 ? 15 : 0
    let muscleScore = 0
    for (const group of candidate.muscleGroups) {
      if (targetMuscles.size > 0 && !targetMuscles.has(group.id)) continue
      muscleScore += (coveredMuscles.get(group.id) ?? 0) === 0 ? 20 : 5
    }
    const score = intensityScore + muscleScore + (candidate.types.length === 1 ? 3 : 0)
    if (score > bestScore || (score === bestScore && best !== null && candidate.id < best.id)) {
      bestScore = score
      best = candidate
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

  const blocks: GeneratedRoutineBlock[] = []

  if (warmup.length > 0) {
    blocks.push({
      type: 'Calentamiento',
      order: blocks.length + 1,
      duration: warmup.length * 5,
      repetitions: null,
      rest: null,
      exercises: warmup.map((s, idx): RoutineStructureExercise => ({
        exerciseId: s.exercise.id,
        exerciseName: s.exercise.name,
        order: idx + 1,
        sets: s.assignedType === 'Fuerza' || s.assignedType === 'Flexibilidad' ? 2 : null,
        repetitions: s.assignedType === 'Fuerza' ? 10 : null,
        time: s.assignedType === 'Cardio' ? 60 : s.assignedType === 'Flexibilidad' ? 30 : null,
        intensity: s.exercise.intensity,
      })),
      blocks: [],
    })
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
