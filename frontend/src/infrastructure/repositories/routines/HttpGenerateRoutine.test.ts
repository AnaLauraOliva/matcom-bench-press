import { describe, expect, it, vi } from 'vitest'

import type { Exercise } from '../../../domain/entities/Exercise'
import type { GenerateRoutineRequest } from '../../../domain/entities/GeneratedRoutine'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { post } }))

import { HttpGenerateRoutine } from './HttpGenerateRoutine'

const exercise: Exercise = {
  id: 1,
  name: 'Press de banca',
  description: '',
  types: ['Fuerza'],
  intensity: 'Alto',
  muscleGroups: [],
}

const request: GenerateRoutineRequest = {
  programs: [
    {
      id: 1,
      name: 'Hipertrofia inicial',
      active: true,
      objective: '',
      description: '',
      enrolledClientsCount: 0,
      routineCount: 0,
      canGenerate: true,
      canValidate: true,
    },
    {
      id: 3,
      name: 'Resistencia general',
      active: true,
      objective: '',
      description: '',
      enrolledClientsCount: 0,
      routineCount: 0,
      canGenerate: true,
      canValidate: true,
    },
  ],
  exercises: [exercise],
  exerciseCount: 8,
  muscleGroupIds: [2],
  typeProportions: { Fuerza: 40, Cardio: 30, Flexibilidad: 30 },
  intensity: 'Medio',
  name: 'Rutina de prueba',
}

describe('HttpGenerateRoutine', () => {
  it('mapea la respuesta real del backend (programNames y blocks)', async () => {
    post.mockResolvedValue({
      data: {
        routine: {
          id: 12,
          name: 'Rutina de prueba',
          date: '2026-12-11T00:00:00.000Z',
          idCreator: 6,
          creatorName: 'Satoru Gojo',
          programNames: ['Hipertrofia inicial', 'Resistencia general'],
          blocks: [
            {
              type: 'Calentamiento',
              order: 1,
              duration: 10,
              repetitions: null,
              rest: null,
              exercises: [
                {
                  exerciseId: 9,
                  exerciseName: 'Estiramiento de pectoral',
                  order: 1,
                  sets: 2,
                  repetitions: null,
                  time: 30,
                  intensity: 'Bajo',
                },
              ],
              blocks: [],
            },
          ],
          hasStructure: true,
          structureVersion: 1,
        },
      },
    })

    const routine = await new HttpGenerateRoutine().generate(request)

    expect(post).toHaveBeenCalledWith('/routines', {
      programIds: [1, 3],
      exercises: [{ idExercise: 1, intensity: 'ALTA' }],
      exerciseCount: 8,
      muscleGroupIds: [2],
      typeProportions: { FUERZA: 40, CARDIO: 30, FLEXIBILIDAD: 30 },
      intensity: 'MEDIA',
      name: 'Rutina de prueba',
    })
    expect(routine).toEqual({
      id: 12,
      name: 'Rutina de prueba',
      program: 'Hipertrofia inicial, Resistencia general',
      programNames: ['Hipertrofia inicial', 'Resistencia general'],
      blocks: [
        {
          type: 'Calentamiento',
          order: 1,
          duration: 10,
          repetitions: null,
          rest: null,
          exercises: [
            {
              exerciseId: 9,
              exerciseName: 'Estiramiento de pectoral',
              order: 1,
              sets: 2,
              repetitions: null,
              time: 30,
              intensity: 'Bajo',
            },
          ],
          blocks: [],
        },
      ],
    })
  })
})
