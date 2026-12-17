import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: api }))

import { HttpExerciseRepository } from './HttpExerciseRepository'

describe('HttpExerciseRepository.create', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
    api.delete.mockReset()
    api.get.mockResolvedValue({
      data: { muscleGroups: [{ id: 1, name: 'Pectorales' }] },
    })
  })

  it('envía la intensidad del ejercicio al backend', async () => {
    api.post.mockResolvedValue({
      data: {
        exercise: {
          id: 11,
          name: 'Press inclinado',
          description: 'Empuje con barra en banco inclinado',
          intensity: 'ALTA',
          types: ['FUERZA'],
          muscleGroupIds: [1],
          date: '2026-12-09T00:00:00.000Z',
          creatorId: 6,
        },
      },
    })

    const repository = new HttpExerciseRepository()
    const created = await repository.create({
      name: '  Press inclinado ',
      description: ' Empuje con barra en banco inclinado ',
      types: ['Fuerza'],
      intensity: 'Alto',
      muscleGroupIds: [1],
    })

    expect(api.post).toHaveBeenCalledWith('/exercises', {
      name: 'Press inclinado',
      description: 'Empuje con barra en banco inclinado',
      intensity: 'ALTA',
      types: ['FUERZA'],
      muscleGroupIds: [1],
    })
    expect(created.intensity).toBe('Alto')
  })
})

describe('HttpExerciseRepository.delete', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
    api.delete.mockReset()
    api.get.mockResolvedValue({
      data: { muscleGroups: [{ id: 1, name: 'Pectorales' }] },
    })
  })

  it('envía la baja del ejercicio al backend', async () => {
    api.delete.mockResolvedValue({ status: 204 })

    const repository = new HttpExerciseRepository()
    await repository.delete(17)

    expect(api.delete).toHaveBeenCalledWith('/exercises/17')
  })
})
