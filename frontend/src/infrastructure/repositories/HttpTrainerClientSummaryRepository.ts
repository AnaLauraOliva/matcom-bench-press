import type {
  AttendedProgram,
  TrainerClientSummaryRepository,
} from '../../application/ports/TrainerClientSummaryRepository'
import {
  summarizeClientActivity,
  type ClientWaitingEnrollment,
  type TrainerClientSummary,
} from '../../domain/entities/TrainerDashboard'
import apiClient from '../http/apiClient'
import type {
  ApiClientPage,
  ApiClientRoutines,
  ApiRoutineAssignmentRequests,
} from './httpMappers'

/** Tamaño máximo de página aceptado por GET /clients. */
const CLIENTS_PAGE_SIZE = 100

/** Cliente inscrito en uno de los programas que atiende el entrenador. */
type ProgramClient = {
  clientId: number
  programName: string
  enrollmentState: string
}

/**
 * Adaptador HTTP del resumen de clientes del entrenador.
 *
 * - GET /clients?programId: inscripciones en los programas atendidos.
 * - GET /clients/:id/routines: rutinas y estado de cada asignación.
 * - GET /request/routine_assignment: solicitudes pendientes.
 *
 * shortcut: las rutinas solo exponen nombres de programa, así que la
 * correspondencia inscripción-rutina se hace por nombre; pasar a ids cuando
 * el backend los añada.
 */
export class HttpTrainerClientSummaryRepository implements TrainerClientSummaryRepository {
  async getSummary(
    trainerId: number,
    attendedPrograms: readonly AttendedProgram[],
  ): Promise<TrainerClientSummary> {
    const [programClients, requests] = await Promise.all([
      this.fetchProgramClients(attendedPrograms),
      this.fetchRequests(),
    ])

    const clientIds = [...new Set(programClients.map((client) => client.clientId))]
    const clients = await Promise.all(
      clientIds.map(async (clientId) => {
        const response = await apiClient.get<ApiClientRoutines>(
          `/clients/${clientId}/routines`,
        )

        return { clientId, routines: response.data.routines }
      }),
    )

    const waitingEnrollments: ClientWaitingEnrollment[] = programClients
      .filter((client) => client.enrollmentState === 'Activo')
      .map((client) => ({ clientId: client.clientId, programName: client.programName }))

    return summarizeClientActivity(
      clients,
      waitingEnrollments,
      requests.map((request) => request.clientId),
      trainerId,
    )
  }

  private async fetchProgramClients(
    programs: readonly AttendedProgram[],
  ): Promise<ProgramClient[]> {
    const pages = await Promise.all(
      programs.map((program) => this.fetchProgramClientPages(program)),
    )

    return pages.flat()
  }

  private async fetchProgramClientPages(program: AttendedProgram): Promise<ProgramClient[]> {
    const firstPage = await this.fetchProgramClientPage(program.id, 1)
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchProgramClientPage(program.id, index + 2),
      ),
    )

    return [firstPage, ...remainingPages].flatMap((page) =>
      page.items.map((client) => ({
        clientId: client.clientId,
        programName: program.name,
        enrollmentState: client.enrollment?.state ?? '',
      })),
    )
  }

  private fetchProgramClientPage(programId: number, page: number): Promise<ApiClientPage> {
    return apiClient
      .get<ApiClientPage>('/clients', {
        params: { programId, page, limit: CLIENTS_PAGE_SIZE },
      })
      .then((response) => response.data)
  }

  private fetchRequests(): Promise<ApiRoutineAssignmentRequests['requests']> {
    return apiClient
      .get<ApiRoutineAssignmentRequests>('/request/routine_assignment')
      .then((response) => response.data.requests)
  }
}
