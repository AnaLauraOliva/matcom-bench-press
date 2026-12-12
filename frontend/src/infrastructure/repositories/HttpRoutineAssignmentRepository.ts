import type {
  AssignRoutineInput,
  RoutineAssignmentRepository,
} from '../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../domain/entities/ClientAssignment'
import apiClient from '../http/apiClient'
import type {
  ApiClientPage,
  ApiClientRoutines,
  ApiProgramPage,
  ApiRoutineAssignmentRequests,
} from './httpMappers'

/** Tamaño máximo de página aceptado por GET /programs y GET /clients. */
const PAGE_SIZE = 100

/** Programa que el entrenador atiende, con lo mínimo para cruzar inscripciones. */
type AttendedProgram = { programId: number; name: string }

/** Inscripción visible para el entrenador, sin sus rutinas resueltas. */
type VisibleEnrollment = Omit<ClientProgramEnrollment, 'routineIds' | 'awaitingNewRoutine'>

/**
 * Adaptador HTTP de las inscripciones y asignaciones de rutinas.
 *
 * - GET /programs: programas donde el entrenador puede generar o validar.
 * - GET /clients?programId: inscripciones visibles en cada programa.
 * - GET /clients/:id/routines: rutinas asignadas, para saber qué programas ya
 *   tienen rutina y cuáles esperan una.
 * - GET /request/routine_assignment: solicitudes pendientes de rutina concreta.
 * - DELETE /request/routine_assignment/:id: rechaza una solicitud.
 * - POST /routines/:id/assignments: asigna una rutina aprobada al cliente; el
 *   backend consume la solicitud pendiente si existe.
 */
export class HttpRoutineAssignmentRepository implements RoutineAssignmentRepository {
  async getEnrollments(): Promise<ClientProgramEnrollment[]> {
    const programs = await this.fetchAttendedPrograms()
    const pages = await Promise.all(
      programs.map((program) => this.fetchClientPages(program)),
    )
    const enrollments = pages.flat()
    const routinesByClient = await this.fetchRoutinesByClient(enrollments)

    return enrollments.map((enrollment) => {
      const routineIds = (routinesByClient.get(enrollment.clientId) ?? [])
        .filter((routine) => routine.programNames.includes(enrollment.programName))
        .map((routine) => routine.id)

      return {
        ...enrollment,
        routineIds,
        awaitingNewRoutine: enrollment.state === 'Activo' && routineIds.length === 0,
      }
    })
  }

  async getPending(): Promise<PendingClientAssignment[]> {
    const enrollments = await this.getEnrollments()

    return enrollments
      .filter((enrollment) => enrollment.awaitingNewRoutine)
      .map((enrollment) => ({
        clientId: enrollment.clientId,
        clientName: enrollment.clientName,
        locationName: enrollment.locationName,
        programId: enrollment.programId,
        programName: enrollment.programName,
        enrollmentDate: enrollment.enrollmentDate,
      }))
  }

  async getRequests(): Promise<RoutineAssignmentRequest[]> {
    const response = await apiClient.get<ApiRoutineAssignmentRequests>(
      '/request/routine_assignment',
    )

    return response.data.requests
  }

  async rejectRequest(requestId: number): Promise<void> {
    await apiClient.delete(`/request/routine_assignment/${requestId}`)
  }

  async assign(input: AssignRoutineInput): Promise<void> {
    await apiClient.post(`/routines/${input.routineId}/assignments`, {
      clientId: input.clientId,
    })
  }

  /** GET /programs ya trae `attends` calculado para el usuario autenticado. */
  private async fetchAttendedPrograms(): Promise<AttendedProgram[]> {
    // shortcut: una página de 100 programas cubre el catálogo actual; paginar si crece.
    const response = await apiClient.get<ApiProgramPage>('/programs', {
      params: { page: 1, limit: PAGE_SIZE },
    })

    return response.data.programs
      .filter((program) => program.attends)
      .map((program) => ({ programId: program.programId, name: program.name }))
  }

  private async fetchClientPages(program: AttendedProgram): Promise<VisibleEnrollment[]> {
    const firstPage = await this.fetchClientPage(program, 1)
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchClientPage(program, index + 2),
      ),
    )

    return [firstPage, ...remainingPages].flatMap((page) =>
      page.items.flatMap((client) =>
        client.enrollment
          ? [
              {
                clientId: client.clientId,
                clientName: client.name,
                locationName: client.location.name,
                programId: program.programId,
                programName: program.name,
                enrollmentDate: client.enrollment.registrationDate,
                state: client.enrollment.state,
              },
            ]
          : [],
      ),
    )
  }

  private fetchClientPage(
    program: AttendedProgram,
    page: number,
  ): Promise<ApiClientPage> {
    return apiClient
      .get<ApiClientPage>('/clients', {
        params: { programId: program.programId, page, limit: PAGE_SIZE },
      })
      .then((response) => response.data)
  }

  private async fetchRoutinesByClient(
    enrollments: readonly VisibleEnrollment[],
  ): Promise<Map<number, ApiClientRoutines['routines']>> {
    const clientIds = [...new Set(enrollments.map((enrollment) => enrollment.clientId))]
    const entries = await Promise.all(
      clientIds.map(async (clientId) => {
        const response = await apiClient.get<ApiClientRoutines>(
          `/clients/${clientId}/routines`,
        )

        return [clientId, response.data.routines] as const
      }),
    )

    return new Map(entries)
  }
}
