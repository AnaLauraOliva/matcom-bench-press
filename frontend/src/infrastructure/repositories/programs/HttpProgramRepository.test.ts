import { describe, expect, it, vi } from 'vitest'

const { get, post, patch, delete: del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('../../http/apiClient', () => ({
  default: { get, post, patch, delete: del },
}))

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

  it('crea y actualiza programas en los endpoints reales', async () => {
    const repository = new HttpProgramRepository()

    post.mockResolvedValueOnce({
      data: {
        program: {
          programId: 10,
          name: 'Fuerza Total',
          objective: 'Fuerza',
          description: 'Desc',
          active: true,
          routineCount: 0,
          enrolledClientsCount: 0,
          permissions: { canGenerate: false, canValidate: false },
          muscleGroups: [{ groupId: 1, name: 'Pectorales' }],
        },
      },
    })

    patch.mockResolvedValueOnce({
      data: {
        program: {
          programId: 10,
          name: 'Fuerza Total Actualizada',
          objective: 'Fuerza',
          description: 'Desc',
          active: false,
          routineCount: 0,
          enrolledClientsCount: 0,
          permissions: { canGenerate: false, canValidate: false },
          muscleGroups: [{ groupId: 1, name: 'Pectorales' }],
        },
      },
    })

    const created = await repository.createProgram({
      name: 'Fuerza Total',
      objective: 'Fuerza',
      description: 'Desc',
      muscleGroupIds: [1],
    })
    expect(post).toHaveBeenCalledWith('/programs', {
      name: 'Fuerza Total',
      objective: 'Fuerza',
      description: 'Desc',
      muscleGroupIds: [1],
    })
    expect(created.id).toBe(10)

    const updated = await repository.updateProgram(10, {
      name: 'Fuerza Total Actualizada',
      active: false,
    })
    expect(patch).toHaveBeenCalledWith('/programs/10', {
      name: 'Fuerza Total Actualizada',
      active: false,
    })
    expect(updated.active).toBe(false)
  })

  it('gestiona permisos de entrenadores, inscripción directa y solicitudes', async () => {
    const repository = new HttpProgramRepository()

    patch.mockResolvedValueOnce({ data: {} })
    post.mockResolvedValueOnce({ data: {} })
    get.mockResolvedValueOnce({
      data: {
        requests: [
          {
            id: 1,
            clientId: 9,
            clientName: 'Light',
            programId: 1,
            programName: 'Hipertrofia',
            date: '2026-12-10T00:00:00.000Z',
            type: 'ASIGNAR',
          },
        ],
      },
    })
    del.mockResolvedValueOnce({ data: {} })

    await repository.setTrainerPermissions({
      programId: 1,
      trainerId: 6,
      canGenerate: true,
      canValidate: true,
    })
    expect(patch).toHaveBeenCalledWith('/programs/1/trainers/6', {
      canGenerate: true,
      canValidate: true,
    })

    await repository.enrollClient({ programId: 1, clientId: 9, state: 'Activo' })
    expect(post).toHaveBeenCalledWith('/programs/1/clients', {
      clientId: 9,
      state: 'Activo',
    })

    const requests = await repository.getEnrollmentRequests()
    expect(get).toHaveBeenCalledWith('/request/training_program')
    expect(requests[0].clientName).toBe('Light')

    await repository.rejectEnrollmentRequest(1)
    expect(del).toHaveBeenCalledWith('/request/training_program/1')
  })
})