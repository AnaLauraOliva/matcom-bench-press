import { describe, expect, it } from 'vitest'

import type { Exercise } from '../../domain/entities/Exercise'
import type { TrainingProgram } from '../../domain/entities/TrainerDashboard'
import { MockGenerateRoutine } from './MockGenerateRoutine'

const programs: TrainingProgram[] = [
  { id: 1, name: 'Hipertrofia inicial', active: true, objetive: 'Fuerza', desciption: '' },
]

const bankExercises: Exercise[] = [
  { id: 1, name: 'Press de banca', description: '', types: ['Fuerza'], intensity: 'Alto', muscleGroups: [{ id: 1, name: 'Pecho' }] },
  { id: 2, name: 'Sentadilla', description: '', types: ['Fuerza'], intensity: 'Alto', muscleGroups: [{ id: 7, name: 'Cuádriceps' }] },
  { id: 3, name: 'Remo con mancuerna', description: '', types: ['Fuerza'], intensity: 'Medio', muscleGroups: [{ id: 2, name: 'Espalda' }] },
  { id: 4, name: 'Caminata rápida', description: '', types: ['Cardio'], intensity: 'Bajo', muscleGroups: [{ id: 7, name: 'Cuádriceps' }] },
  { id: 5, name: 'Estiramiento pectoral', description: '', types: ['Flexibilidad'], intensity: 'Bajo', muscleGroups: [{ id: 1, name: 'Pecho' }] },
]

describe('MockGenerateRoutine', () => {
  it('genera automáticamente desde availableExercises cuando no hay ejercicios seleccionados', async () => {
    const generator = new MockGenerateRoutine()

    const routine = await generator.generate({
      programs,
      exercises: [],
      availableExercises: bankExercises,
      exerciseCount: 4,
      muscleGroupIds: [1, 2],
      typeProportions: { Fuerza: 50, Cardio: 25, Flexibilidad: 25 },
      intensity: 'Alto',
      name: '',
    })

    expect(routine.name).toBe('Rutina · Hipertrofia inicial')
    expect(routine.exercises).toHaveLength(4)
    expect(routine.blocks[0]?.type).toBe('Calentamiento')
    const allBlockExercises = routine.blocks.flatMap((block) => block.exercises)
    expect(allBlockExercises).toHaveLength(4)
  })

  it('conserva la intensidad propia de cada ejercicio dentro de los bloques', async () => {
    const generator = new MockGenerateRoutine()

    const routine = await generator.generate({
      programs,
      exercises: [bankExercises[0], bankExercises[3]],
      availableExercises: bankExercises,
      exerciseCount: 2,
      muscleGroupIds: [],
      typeProportions: { Fuerza: 50, Cardio: 50, Flexibilidad: 0 },
      intensity: 'Medio',
      name: 'Mixta',
    })

    const press = routine.blocks
      .flatMap((block) => block.exercises)
      .find((entry) => entry.exerciseId === 1)
    expect(press?.intensity).toBe('Alto')
  })

  it('rechaza generar si hay más ejercicios seleccionados que exerciseCount', async () => {
    const generator = new MockGenerateRoutine()

    await expect(
      generator.generate({
        programs,
        exercises: [bankExercises[0], bankExercises[1], bankExercises[2]],
        availableExercises: bankExercises,
        exerciseCount: 2,
        muscleGroupIds: [],
        typeProportions: { Fuerza: 50, Cardio: 30, Flexibilidad: 20 },
        intensity: 'Medio',
        name: '',
      }),
    ).rejects.toThrow(/no puede ser menor/i)
  })
})
