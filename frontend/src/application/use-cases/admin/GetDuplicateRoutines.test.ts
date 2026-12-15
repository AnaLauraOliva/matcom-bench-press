import { describe, expect, it, vi } from 'vitest'

import type {
  RoutineStructure,
  RoutineSummary,
} from '../../../domain/entities/Routine'
import type { RoutineRepository } from '../../ports/RoutineRepository'
import { GetDuplicateRoutines } from './GetDuplicateRoutines'

const ROUTINES: RoutineSummary[] = [1, 2].map((id) => ({
  id,
  name: 'Rutina repetida',
  date: '2026-12-01',
  idCreator: 3,
  creatorName: 'Carlos Pérez',
  programNames: ['Hipertrofia'],
  assignedClientsCount: 0,
  validationStatus: 'Aprobada',
}))

const STRUCTURE: RoutineStructure = {
  hasStructure: true,
  blocks: [
    {
      type: 'Serie',
      order: 1,
      duration: null,
      repetitions: null,
      rest: null,
      exercises: [
        {
          exerciseId: 5,
          exerciseName: 'Press banca',
          order: 1,
          sets: 3,
          repetitions: 10,
          time: null,
          intensity: 'Medio',
        },
      ],
      blocks: [],
    },
  ],
}

function repositoryWith(
  getStructure: (id: number) => Promise<RoutineStructure>,
): RoutineRepository {
  return {
    getAll: vi.fn().mockResolvedValue(ROUTINES),
    getStructure: vi.fn(getStructure),
    createManualRoutine: vi.fn(),
    updateManualRoutine: vi.fn(),
    delete: vi.fn(),
  } as unknown as RoutineRepository
}

describe('GetDuplicateRoutines', () => {
  it('consulta la estructura de cada rutina y devuelve los grupos repetidos', async () => {
    const repository = repositoryWith(() => Promise.resolve(STRUCTURE))

    const groups = await new GetDuplicateRoutines(repository).execute()

    expect(repository.getStructure).toHaveBeenCalledTimes(2)
    expect(groups).toHaveLength(1)
    expect(groups[0].routines).toHaveLength(2)
  })

  it('ignora la rutina cuya estructura no se puede leer', async () => {
    const repository = repositoryWith((id) =>
      id === 1 ? Promise.reject(new Error('sin MongoDB')) : Promise.resolve(STRUCTURE),
    )

    const groups = await new GetDuplicateRoutines(repository).execute()

    expect(groups).toEqual([])
  })
})
