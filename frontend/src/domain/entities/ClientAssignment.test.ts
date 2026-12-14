import { describe, expect, it } from 'vitest'

import {
  assignmentMatchesSearch,
  pendingClientAssignments,
  type ClientProgramEnrollment,
  type PendingClientAssignment,
} from './ClientAssignment'

function assignment(overrides: Partial<PendingClientAssignment> = {}): PendingClientAssignment {
  return {
    clientId: 9,
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('asignaciones pendientes', () => {
  it('busca por cliente, sede o programa sin distinguir mayúsculas', () => {
    const sample = assignment()

    expect(assignmentMatchesSearch(sample, 'ana')).toBe(true)
    expect(assignmentMatchesSearch(sample, 'PÉREZ')).toBe(true)
    expect(assignmentMatchesSearch(sample, 'centro')).toBe(true)
    expect(assignmentMatchesSearch(sample, 'hipertrofia')).toBe(true)
    expect(assignmentMatchesSearch(sample, 'movilidad')).toBe(false)
    expect(assignmentMatchesSearch(sample, '   ')).toBe(true)
  })
})

function assignedRoutine(id: number) {
  return { id, idCreator: 3, assignmentState: 'Activo' }
}

function enrollment(
  overrides: Partial<ClientProgramEnrollment> & Pick<ClientProgramEnrollment, 'clientId'>,
): ClientProgramEnrollment {
  return {
    clientName: 'Ana Pérez',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
    state: 'Activo',
    routines: [],
    ...overrides,
  }
}

describe('inscripciones pendientes de rutina', () => {
  it('incluye solo las activas sin rutina en su programa', () => {
    const pending = pendingClientAssignments([
      enrollment({ clientId: 9 }),
      enrollment({ clientId: 15, routines: [assignedRoutine(7)] }),
      enrollment({ clientId: 17, state: 'Inactivo' }),
      enrollment({ clientId: 16, state: 'Completado', routines: [assignedRoutine(8)] }),
    ])

    expect(pending).toEqual([
      {
        clientId: 9,
        clientName: 'Ana Pérez',
        locationName: 'Sede Centro',
        programId: 1,
        programName: 'Hipertrofia inicial',
        enrollmentDate: '2026-10-01T00:00:00.000Z',
      },
    ])
  })
})
