import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
} from '../../../domain/entities/ClientAssignment'
import type {
  AssignRoutineInput,
  RoutineAssignmentRepository,
} from '../../ports/RoutineAssignmentRepository'
import { AssignRoutine } from './AssignRoutine'

class RecordingRepository implements RoutineAssignmentRepository {
  readonly assignments: AssignRoutineInput[] = []

  async getPending(): Promise<PendingClientAssignment[]> {
    return []
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return []
  }

  async getRequests(): Promise<[]> {
    return []
  }

  async assign(input: AssignRoutineInput): Promise<void> {
    this.assignments.push(input)
  }

  async rejectRequest(): Promise<void> {}
}

describe('AssignRoutine', () => {
  it('delega la asignación en el repositorio', async () => {
    const repository = new RecordingRepository()
    const assignRoutine = new AssignRoutine(repository)
    const input: AssignRoutineInput = { clientId: 9, routineId: 2, programId: 1 }

    await assignRoutine.execute(input)

    expect(repository.assignments).toEqual([input])
  })
})
