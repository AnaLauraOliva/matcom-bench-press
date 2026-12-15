import { describe, expect, it } from 'vitest'

import type { Exercise } from '../../../domain/entities/Exercise'
import type { GenerateRoutineRequest } from '../../../domain/entities/GeneratedRoutine'
import { MockGenerateRoutine } from './MockGenerateRoutine'
import { MockRoutineRepository } from './MockRoutineRepository'

function exercise(id: number, name: string, intensity: Exercise['intensity'] = 'Medio'): Exercise {
  return { id, name, description: '', types: ['Fuerza'], intensity, muscleGroups: [] }
}

function request(exercises: Exercise[]): GenerateRoutineRequest {
  return {
    programs: [{
      id: 1,
      name: 'Hipertrofia inicial',
      active: true,
      objective: '',
      description: '',
      enrolledClientsCount: 0,
      routineCount: 0,
      canGenerate: true,
      canValidate: true,
    }],
    exercises,
    exerciseCount: exercises.length,
    muscleGroupIds: [],
    typeProportions: { Fuerza: 100, Cardio: 0, Flexibilidad: 0 },
    intensity: 'Medio',
    name: 'Rutina de prueba',
  }
}

describe('MockGenerateRoutine', () => {
  it('genera la estructura de MongoDB con circuito anidado y descanso', async () => {
    const exercises = [
      exercise(1, 'Sentadilla', 'Alto'),
      exercise(2, 'Flexiones', 'Medio'),
      exercise(3, 'Plancha', 'Bajo'),
      exercise(4, 'Caminata rápida', 'Medio'),
    ]

    const routine = await new MockGenerateRoutine().generate(request(exercises))

    expect(routine.blocks.map((block) => block.type)).toEqual([
      'Calentamiento',
      'Circuito',
      'Descanso',
    ])

    const [warmup, main, rest] = routine.blocks

    expect(warmup.duration).toBe(5)
    expect(warmup.exercises[0]).toMatchObject({
      exerciseId: 1,
      exerciseName: 'Sentadilla',
      order: 1,
      sets: null,
      time: 5,
      intensity: 'Bajo',
    })

    expect(main.repetitions).toBe(3)
    expect(main.exercises).toEqual([])
    expect(main.blocks).toHaveLength(2)
    expect(main.blocks[0].exercises[0]).toMatchObject({
      exerciseId: 2,
      sets: 3,
      repetitions: 10,
      intensity: 'Medio',
    })
    expect(main.blocks[1].exercises).toHaveLength(1)

    expect(rest).toMatchObject({ duration: 3, exercises: [], blocks: [] })
  })

  it('usa un bloque de serie cuando solo quedan dos ejercicios principales', async () => {
    const routine = await new MockGenerateRoutine().generate(
      request([exercise(1, 'Sentadilla'), exercise(2, 'Flexiones'), exercise(3, 'Plancha')]),
    )

    // Un ejercicio calienta y los otros dos forman la serie principal.
    expect(routine.blocks.map((block) => block.type)).toEqual([
      'Calentamiento',
      'Serie',
      'Descanso',
    ])
    expect(routine.blocks[1].exercises).toHaveLength(2)
    expect(routine.blocks[1].rest).toBe(1)
  })

  it('persiste la rutina generada para que el listado y el editor tengan un id', async () => {
    const routine = await new MockGenerateRoutine().generate(
      request([exercise(1, 'Sentadilla'), exercise(2, 'Flexiones'), exercise(3, 'Plancha')]),
    )

    const { id } = routine
    if (id === undefined) throw new Error('La rutina generada no recibió id.')
    expect(id).toBeTypeOf('number')

    const repository = new MockRoutineRepository()
    const structure = await repository.getStructure(id)
    expect(structure.hasStructure).toBe(true)
    expect(structure.blocks.map((block) => block.type)).toEqual(
      routine.blocks.map((block) => block.type),
    )

    const routines = await repository.getAll()
    expect(routines.some((item) => item.id === id)).toBe(true)
  })
})
