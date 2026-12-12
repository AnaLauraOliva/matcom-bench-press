import type { RoutineAssignmentRepository } from '../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../domain/entities/ClientAssignment'

/**
 * Inscripciones de demostración a los programas que atiende el entrenador.
 *
 * Las que esperan una nueva rutina alimentan la lista de espera, tengan o no
 * rutinas asignadas; el resto ya no espera ninguna.
 */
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
    clientId: 11,
    clientName: 'Luis Martín',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-03T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 10,
    clientName: 'Marta Ruiz',
    locationName: 'Sede Centro',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-05T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 12,
    clientName: 'Diego Fernández',
    locationName: 'Sede Sur',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-08T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 13,
    clientName: 'Carmen López',
    locationName: 'Sede Norte',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-12T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 14,
    clientName: 'Javier Torres',
    locationName: 'Sede Sur',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-15T00:00:00.000Z',
    state: 'Activo',
    routineIds: [],
    awaitingNewRoutine: true,
  },
  {
    clientId: 15,
    clientName: 'Sofía Herrera',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20T00:00:00.000Z',
    state: 'Completado',
    routineIds: [7, 1],
    awaitingNewRoutine: false,
  },
  {
    clientId: 16,
    clientName: 'Pablo Navarro',
    locationName: 'Sede Norte',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-09-28T00:00:00.000Z',
    state: 'Activo',
    routineIds: [8],
    awaitingNewRoutine: true,
  },
  {
    clientId: 17,
    clientName: 'Elena Castro',
    locationName: 'Sede Sur',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-09-15T00:00:00.000Z',
    state: 'Inactivo',
    routineIds: [9],
    awaitingNewRoutine: false,
  },
]

/** Solicitudes de demostración con rutinas existentes en el mock. */
const REQUESTS: RoutineAssignmentRequest[] = [
  {
    id: 1,
    clientId: 9,
    clientName: 'Ana Pérez',
    routineId: 1,
    routineName: 'Fuerza · Tren superior',
    date: '2026-12-11T00:00:00.000Z',
    type: 'ASIGNAR',
  },
  {
    id: 2,
    clientId: 16,
    clientName: 'Pablo Navarro',
    routineId: 5,
    routineName: 'Resistencia inicial',
    date: '2026-12-10T00:00:00.000Z',
    type: 'REASIGNAR',
  },
  {
    id: 3,
    clientId: 17,
    clientName: 'Elena Castro',
    routineId: 2,
    routineName: 'Movilidad y flexibilidad',
    date: '2026-12-09T00:00:00.000Z',
    type: 'DESASIGNAR',
  },
]

/** Proporciona inscripciones y asignaciones pendientes de demostración sin backend. */
export class MockRoutineAssignmentRepository implements RoutineAssignmentRepository {
  private requests = [...REQUESTS]

  async getPending(): Promise<PendingClientAssignment[]> {
    return ENROLLMENTS.filter(
      (enrollment) => enrollment.state === 'Activo' && enrollment.routineIds.length === 0,
    ).map(
      ({ clientId, clientName, locationName, programId, programName, enrollmentDate }) => ({
        clientId,
        clientName,
        locationName,
        programId,
        programName,
        enrollmentDate,
      }),
    )
  }

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    return ENROLLMENTS
  }

  async getRequests(): Promise<RoutineAssignmentRequest[]> {
    return this.requests
  }

  /**
   * shortcut: el mock no guarda asignaciones ni rechazos en disco; la UI
   * elimina las filas en memoria.
   */
  async assign(): Promise<void> {}

  async rejectRequest(requestId: number): Promise<void> {
    this.requests = this.requests.filter((request) => request.id !== requestId)
  }
}
