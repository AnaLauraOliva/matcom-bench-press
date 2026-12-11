import { describe, expect, it } from 'vitest'

import { assignmentMatchesSearch, type PendingClientAssignment } from './ClientAssignment'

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
