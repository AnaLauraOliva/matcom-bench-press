import { describe, expect, it } from 'vitest'

import type {
  ClientProgramEnrollment,
  RoutineAssignmentRequest,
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
    routines: [],
  },
  {
    clientId: 15,
    clientName: 'Sofía Herrera',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20T00:00:00.000Z',
    state: 'Completado',
    routines: [
      { id: 7, idCreator: 3, assignmentState: 'Completado' },
      { id: 1, idCreator: 6, assignmentState: 'Activo' },
    ],
  },
]

class StubRepository implements RoutineAssignmentRepository {
  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return ENROLLMENTS
  }

  async getRequests(): Promise<RoutineAssignmentRequest[]> {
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
