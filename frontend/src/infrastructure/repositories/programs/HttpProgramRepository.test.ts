import { describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import type { ApiProgram, ApiTrainerPrograms } from '../shared/httpMappers'
import { HttpProgramRepository } from './HttpProgramRepository'

const apiPrograms: ApiProgram[] = [
  {
    programId: 1,
    name: 'Hipertrofia inicial',
    active: true,
    objective: '',
    description: '',
    routineCount: 3,
    enrolledClientsCount: 12,
    attends: true,
  },
  {
    programId: 2,
    name: 'Resistencia general',
    active: true,
    objective: '',
    description: '',
    routineCount: 3,
    enrolledClientsCount: 7,
    attends: true,
  },
]

const trainerPrograms: ApiTrainerPrograms = {
  trainerId: 6,
  programs: [
    { programId: 1, permissions: { canGenerate: true, canValidate: true } },
    { programId: 2, permissions: { canGenerate: false, canValidate: true } },
  ],
}

function mockCatalog() {
  get.mockImplementation((url: string) => {
    if (url === '/programs') {
      return Promise.resolve({
        data: { programs: apiPrograms, page: 1, limit: 100, total: 2, totalPages: 1 },
      })
    }
    if (url === '/trainers/6/programs') {
      return Promise.resolve({ data: trainerPrograms })
    }
    return Promise.reject(new Error(`URL inesperada: ${url}`))
  })
}

describe('HttpProgramRepository', () => {
  it('combina el catálogo con los permisos del entrenador', async () => {
    mockCatalog()

    const programs = await new HttpProgramRepository().getAll(6)

    expect(programs.map((program) => [program.id, program.canGenerate, program.canValidate])).toEqual([
      [1, true, true],
      [2, false, true],
    ])
    expect(get).toHaveBeenCalledWith('/trainers/6/programs')
  })

  it('deja los permisos en falso si no se indica entrenador', async () => {
    mockCatalog()

    const programs = await new HttpProgramRepository().getAll()

    expect(programs.every((program) => !program.canGenerate && !program.canValidate)).toBe(true)
    expect(get).not.toHaveBeenCalledWith(expect.stringContaining('/trainers/'))
  })

  it('obtiene los grupos musculares del detalle del programa', async () => {
    get.mockResolvedValueOnce({
      data: {
        program: {
          ...apiPrograms[0],
          muscleGroups: [{ groupId: 1, name: 'Pectorales' }],
        },
      },
    })

    const groups = await new HttpProgramRepository().getMuscleGroups(1)

    expect(get).toHaveBeenCalledWith('/programs/1')
    expect(groups).toEqual([{ id: 1, name: 'Pectorales' }])
  })
})
