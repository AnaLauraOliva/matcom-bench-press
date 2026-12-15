import { describe, expect, it } from 'vitest'

import type { RoutineValidationInput } from '../../../domain/entities/Routine'
import type { RoutineValidationRepository } from '../../ports/RoutineValidationRepository'
import { ValidateRoutine } from './ValidateRoutine'

class RecordingRepository implements RoutineValidationRepository {
  readonly decisions: RoutineValidationInput[] = []

  async decide(input: RoutineValidationInput): Promise<void> {
    this.decisions.push(input)
  }
}

describe('ValidateRoutine', () => {
  it('delega la decisión en el repositorio', async () => {
    const repository = new RecordingRepository()
    const validateRoutine = new ValidateRoutine(repository)
    const input: RoutineValidationInput = { routineId: 7, decision: 'approve' }

    await validateRoutine.execute(input)

    expect(repository.decisions).toEqual([input])
  })

  it('exige observaciones al rechazar una rutina', async () => {
    const repository = new RecordingRepository()
    const validateRoutine = new ValidateRoutine(repository)

    await expect(
      validateRoutine.execute({ routineId: 7, decision: 'reject', observations: '  ' }),
    ).rejects.toThrow('observaciones')
    expect(repository.decisions).toEqual([])
  })

  it('envía el rechazo con sus observaciones', async () => {
    const repository = new RecordingRepository()
    const validateRoutine = new ValidateRoutine(repository)
    const input: RoutineValidationInput = {
      routineId: 7,
      decision: 'reject',
      observations: 'Aumenta el descanso entre series.',
    }

    await validateRoutine.execute(input)

    expect(repository.decisions).toEqual([input])
  })
})
