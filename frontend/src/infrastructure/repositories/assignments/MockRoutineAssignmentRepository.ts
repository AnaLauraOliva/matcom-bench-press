import type { RoutineAssignmentRepository } from '../../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  RoutineAssignmentRequest,
} from '../../../domain/entities/ClientAssignment'
import { AUTH_SESSION_KEY } from '../auth/LocalStorageSessionRepository'

/**
 * Marca de las rutinas del mock creadas por la cuenta con sesión activa.
 *
 * Se sustituye por el id del usuario guardado al listar las inscripciones, igual
 * que hace `MockRoutineRepository` con las rutinas propias.
 */
const OWN_CREATOR = 0

/**
 * Inscripciones de demostración a los programas que atiende el entrenador.
 * Las activas sin rutina alimentan la lista de espera.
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
    routines: [],
  },
  {
    clientId: 11,
    clientName: 'Luis Martín',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-10-03T00:00:00.000Z',
    state: 'Activo',
    routines: [],
  },
  {
    clientId: 10,
    clientName: 'Marta Ruiz',
    locationName: 'Sede Centro',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-05T00:00:00.000Z',
    state: 'Activo',
    routines: [],
  },
  {
    clientId: 12,
    clientName: 'Diego Fernández',
    locationName: 'Sede Sur',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-10-08T00:00:00.000Z',
    state: 'Activo',
    routines: [],
  },
  {
    clientId: 13,
    clientName: 'Carmen López',
    locationName: 'Sede Norte',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-12T00:00:00.000Z',
    state: 'Activo',
    routines: [],
  },
  {
    clientId: 14,
    clientName: 'Javier Torres',
    locationName: 'Sede Sur',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-10-15T00:00:00.000Z',
    state: 'Activo',
    routines: [],
  },
  {
    clientId: 15,
    clientName: 'Sofía Herrera',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20T00:00:00.000Z',
    state: 'Completado',
    routines: [
      { id: 7, idCreator: 3, assignmentState: 'Completado' },
      { id: 1, idCreator: OWN_CREATOR, assignmentState: 'Activo' },
    ],
  },
  {
    clientId: 16,
    clientName: 'Pablo Navarro',
    locationName: 'Sede Norte',
    programId: 2,
    programName: 'Resistencia general',
    enrollmentDate: '2026-09-28T00:00:00.000Z',
    state: 'Activo',
    routines: [{ id: 8, idCreator: 4, assignmentState: 'Activo' }],
  },
  {
    clientId: 17,
    clientName: 'Elena Castro',
    locationName: 'Sede Sur',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    enrollmentDate: '2026-09-15T00:00:00.000Z',
    state: 'Inactivo',
    routines: [{ id: 9, idCreator: OWN_CREATOR, assignmentState: 'Activo' }],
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

  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    const ownCreator = this.ownCreatorId()

    return ENROLLMENTS.map((enrollment) => ({
      ...enrollment,
      routines: enrollment.routines.map((routine) =>
        routine.idCreator === OWN_CREATOR
          ? { ...routine, idCreator: ownCreator }
          : routine,
      ),
    }))
  }

  /** Usuario con sesión activa, al que se atribuyen las rutinas propias. */
  private ownCreatorId(): number {
    try {
      const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) ?? 'null') as {
        user?: { idUser: number }
      } | null

      return session?.user?.idUser ?? OWN_CREATOR
    } catch {
      return OWN_CREATOR
    }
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
