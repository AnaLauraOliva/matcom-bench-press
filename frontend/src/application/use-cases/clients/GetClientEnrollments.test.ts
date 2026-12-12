import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
} from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'
import { GetClientEnrollments } from './GetClientEnrollments'

const ENROLLMENTS: ClientProgramEnrollment[] = [
  {
    clientId: 9,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 15,
    clientName: 'Sofía Herrera',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20T00:00:00.000Z',
    state: 'Completado',
    routineIds: [7, 1],
    awaitingNewRoutine: false,
  },
]

class StubRepository implements RoutineAssignmentRepository {
  async getPending(): Promise<PendingClientAssignment[]> {
    return []
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return ENROLLMENTS
  }

  async getRequests(): Promise<[]> {
    return []
  }

  async assign(): Promise<void> {}

  async rejectRequest(): Promise<void> {}
}

describe('GetClientEnrollments', () => {
  it('devuelve las inscripciones del repositorio', async () => {
    const getClientEnrollments = new GetClientEnrollments(new StubRepository())

    await expect(getClientEnrollments.execute()).resolves.toEqual(ENROLLMENTS)
  })
})
