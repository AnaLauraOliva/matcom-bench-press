import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'
import { RejectRoutineAssignmentRequest } from './RejectRoutineAssignmentRequest'

class RecordingRepository implements RoutineAssignmentRepository {
  readonly rejectedIds: number[] = []

  async getPending(): Promise<PendingClientAssignment[]> {
    return []
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return []
  }

  async getRequests(): Promise<RoutineAssignmentRequest[]> {
    return []
  }

  async assign(): Promise<void> {}

  async rejectRequest(requestId: number): Promise<void> {
    this.rejectedIds.push(requestId)
  }
}

describe('RejectRoutineAssignmentRequest', () => {
  it('delega el rechazo en el repositorio', async () => {
    const repository = new RecordingRepository()
    const rejectRequest = new RejectRoutineAssignmentRequest(repository)

    await rejectRequest.execute(7)

    expect(repository.rejectedIds).toEqual([7])
  })
})
