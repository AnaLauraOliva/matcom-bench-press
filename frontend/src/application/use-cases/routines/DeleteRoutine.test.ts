import { describe, expect, it } from 'vitest'

import type { RoutineRepository } from '../../ports/RoutineRepository'
import { DeleteRoutine } from './DeleteRoutine'

describe('DeleteRoutine', () => {
  it('llama al repositorio con el id de la rutina', async () => {
    let deletedId: number | null = null
    const repository: RoutineRepository = {
      getAll: async () => [],
      getStructure: async () => ({ blocks: [], hasStructure: false }),
      createManualRoutine: async () => 1,
      updateManualRoutine: async () => undefined,
      delete: async (routineId: number) => {
        deletedId = routineId
      },
    }

    const deleteRoutine = new DeleteRoutine(repository)
    await deleteRoutine.execute(42)

    expect(deletedId).toBe(42)
  })
})
