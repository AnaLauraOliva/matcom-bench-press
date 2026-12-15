import type { GenerateRoutinePort } from '../../../application/ports/GenerateRoutinePort'
import type {
  GenerateRoutineRequest,
  GeneratedRoutine,
  GeneratedRoutineBlock,
} from '../../../domain/entities/GeneratedRoutine'
import type { RoutineStructureExercise } from '../../../domain/entities/Routine'
import type { Exercise, ExerciseType, IntensityLevel } from '../../../domain/entities/Exercise'
import { saveGeneratedMockRoutine } from './MockRoutineRepository'

/** Repeticiones sugeridas por intensidad en el mock. */
const REPETITIONS: Record<IntensityLevel, number> = {
  Bajo: 14,
  Medio: 10,
  Alto: 6,
}

const EXERCISE_TYPES: ExerciseType[] = ['Fuerza', 'Cardio', 'Flexibilidad']

/**
 * Genera una rutina a partir de los parámetros de creación.
 *
 * El mock distribuye los ejercicios seleccionados respetando la proporción
 * de ejercicios por tipo y devuelve la estructura que MongoDB guarda para una
 * rutina: calentamiento, bloque principal (serie o circuitos anidados) y
 * descanso, con la misma forma que muestra la sección de Rutinas. También la
 * persiste en el almacén mock para que el listado y el editor posterior
 * dispongan de un id real.
 */
export class MockGenerateRoutine implements GenerateRoutinePort {
  async generate(request: GenerateRoutineRequest): Promise<GeneratedRoutine> {
    const selected: Exercise[] = []
    const add = (exercise: Exercise) => {
      if (!selected.some((item) => item.id === exercise.id)) {
        selected.push(exercise)
      }
    }

    const count = Math.max(1, Math.min(request.exerciseCount, request.exercises.length))
    const proportions = this.normalizeProportions(request.typeProportions)

    // Distribuye la cantidad total respetando la proporción por tipo.
    for (const type of EXERCISE_TYPES) {
      const share = Math.round(count * proportions[type])
      for (const exercise of request.exercises.filter((item) => item.types.includes(type))) {
        if (selected.length >= share) break
        add(exercise)
      }
    }

    // Completa con ejercicios restantes si las proporciones quedaron vacías.
    for (const exercise of request.exercises) {
      if (selected.length >= count) break
      add(exercise)
    }

    const names = request.programs.map((program) => program.name)
    const requestedName = request.name?.trim()
    const name = requestedName || (names.length > 0 ? `Rutina · ${names.join(', ')}` : 'Rutina generada')
    const blocks = this.buildBlocks(selected)

    return {
      id: saveGeneratedMockRoutine(name, names, blocks),
      name,
      program: names.join(', '),
      programNames: names,
      blocks,
    }
  }

  /** Normaliza las proporciones de tipo para sumar 1. */
  private normalizeProportions(input: Record<ExerciseType, number>): Record<ExerciseType, number> {
    const total = EXERCISE_TYPES.reduce((sum, type) => sum + (input[type] ?? 0), 0)
    const base: Record<ExerciseType, number> =
      total > 0 ? input : { Fuerza: 40, Cardio: 30, Flexibilidad: 30 }
    const baseTotal = EXERCISE_TYPES.reduce((sum, type) => sum + base[type], 0)

    return {
      Fuerza: base.Fuerza / baseTotal,
      Cardio: base.Cardio / baseTotal,
      Flexibilidad: base.Flexibilidad / baseTotal,
    }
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

    return blocks
  }
}
