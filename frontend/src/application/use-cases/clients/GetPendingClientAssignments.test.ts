import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
} from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'
import { GetPendingClientAssignments } from './GetPendingClientAssignments'

const PENDING: PendingClientAssignment[] = [
  {
    clientId: 9,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
  },
  {
    clientId: 10,
    clientName: 'Luis Martín',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-03T00:00:00.000Z',
  },
]

class StubRepository implements RoutineAssignmentRepository {
  async getPending(): Promise<PendingClientAssignment[]> {
    return PENDING
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return []
  }

  async getRequests(): Promise<[]> {
    return []
  }

  async assign(): Promise<void> {}

  async rejectRequest(): Promise<void> {}
}

describe('GetPendingClientAssignments', () => {
  it('devuelve las asignaciones pendientes del repositorio', async () => {
    const getPending = new GetPendingClientAssignments(new StubRepository())

    await expect(getPending.execute()).resolves.toEqual(PENDING)
  })
})
