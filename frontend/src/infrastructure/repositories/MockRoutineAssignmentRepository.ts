import type { RoutineAssignmentRepository } from '../../application/ports/RoutineAssignmentRepository'
import type { PendingClientAssignment } from '../../domain/entities/ClientAssignment'

/** Clientes de demostración inscritos que esperan rutina en varios programas. */
const PENDING: PendingClientAssignment[] = [
  {
    clientId: 9,
    clientName: 'Ana Pérez',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
  },
  {
    clientId: 11,
    clientName: 'Luis Martín',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-03T00:00:00.000Z',
  },
  {
    clientId: 10,
    clientName: 'Marta Ruiz',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-05T00:00:00.000Z',
  },
  {
    clientId: 12,
    clientName: 'Diego Fernández',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-08T00:00:00.000Z',
  },
  {
    clientId: 13,
    clientName: 'Carmen López',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-12T00:00:00.000Z',
  },
  {
    clientId: 14,
    clientName: 'Javier Torres',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-15T00:00:00.000Z',
  },
]

/** Proporciona asignaciones pendientes de demostración sin backend. */
export class MockRoutineAssignmentRepository implements RoutineAssignmentRepository {
  async getPending(): Promise<PendingClientAssignment[]> {
    return PENDING
  }

  /**
   * shortcut: el mock no guarda asignaciones; la UI elimina la fila en memoria.
   */
  async assign(): Promise<void> {}
}
