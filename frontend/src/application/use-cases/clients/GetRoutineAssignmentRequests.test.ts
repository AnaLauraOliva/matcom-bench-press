import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'
import { GetRoutineAssignmentRequests } from './GetRoutineAssignmentRequests'

const REQUESTS: RoutineAssignmentRequest[] = [
  {
    id: 7,
    clientId: 9,
    clientName: 'Light Yagami',
    routineId: 2,
    routineName: 'Resistencia básica',
    date: '2026-12-11T00:00:00.000Z',
    type: 'ASIGNAR',
  },
]

class StubRepository implements RoutineAssignmentRepository {
  async getPending(): Promise<PendingClientAssignment[]> {
    return []
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return []
  }

  async getRequests(): Promise<RoutineAssignmentRequest[]> {
    return REQUESTS
  }

  async assign(): Promise<void> {}

  async rejectRequest(): Promise<void> {}
}

describe('GetRoutineAssignmentRequests', () => {
  it('devuelve las solicitudes del repositorio', async () => {
    const getRequests = new GetRoutineAssignmentRequests(new StubRepository())

    await expect(getRequests.execute()).resolves.toEqual(REQUESTS)
  })
})
