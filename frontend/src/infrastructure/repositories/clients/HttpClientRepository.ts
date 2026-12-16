import apiClient from '../../http/apiClient'
import { downloadReportPdf } from '../../http/downloadReportPdf'
import type { ClientRepository } from '../../../application/ports/ClientRepository'
import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type {
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ExerciseAbandonmentReport,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { GymProgram } from '../../../domain/entities/ClientProfile'
import type { IntensityLevel } from '../../../domain/entities/Exercise'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type { RoutineStructureBlock } from '../../../domain/entities/Routine'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import type { ApiRoutineDetail, ApiRoutinePage } from '../shared/httpMappers'
import {
  mapAdjustmentRequest,
  mapClientProfile,
  mapClientProgressReport,
  mapClientRoutine,
  mapAvailableProgramRoutine,
  mapEnrollmentRequest,
  mapExerciseAbandonmentReport,
  mapGymProgram,
  mapRoutineAssignmentRequest,
  mapTrainerOption,
  mapTrainingSession,
  type ApiAdjustmentRequest,
  type ApiAdjustmentTrainerOption,
  type ApiClientProgramEnrollment,
  type ApiClientUserDetails,
  type ApiEnrollmentRequest,
  type ApiExerciseAbandonmentReport,
  type ApiProgressReport,
  type ApiRoutineAssignmentRequest,
  type ApiRoutinePerformanceReport,
  type ApiTrainingSession,
  type ApiTrainingSessionPage,
} from './clientMappers'
import type {
  ApiProgram,
  ApiProgramPage,
  ApiRoutineSummary,
} from '../shared/httpMappers'

const PAGE_SIZE = 100

/** Respuesta de `GET /api/programs/:id/routines`. */
type ApiProgramRoutinesPage = {
  program: ApiProgram
  routines: ApiRoutineSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}
const PROGRESS_RECENT_LIMIT = 50

function extractApiError(error: unknown, fallback: string): Error {
  return new Error(getApiErrorMessage(error, fallback))
}

function collectIntensitiesFromBlocks(
  blocks: readonly RoutineStructureBlock[],
  target: Map<number, IntensityLevel>,
): void {
  for (const block of blocks) {
    for (const exercise of block.exercises) {
      if (!target.has(exercise.exerciseId)) {
        target.set(exercise.exerciseId, exercise.intensity)
      }
    }
    if (block.blocks.length > 0) {
      collectIntensitiesFromBlocks(block.blocks, target)
    }
  }
}

/**
 * Adaptador HTTP conectado a los endpoints reales del backend:
 * - GET/PATCH /api/users/:id y PATCH /api/users/:id/deactivate
 * - GET /api/clients/:id/programs
 * - GET /api/routines y GET /api/routines/:id?blocks=true
 * - GET /api/routines/:id/adjustment-trainers
 * - GET/POST /api/adjustment-requests y PATCH /api/adjustment-requests/:id
 * - GET/POST /api/sessions
 * - GET /api/report/progress y GET /api/report/routine-performance
 */
export class HttpClientRepository implements ClientRepository {
  private cachedRoutines: ClientRoutine[] = []

  async getProfileById(idUser: number): Promise<ClientProfile> {
    try {
      const [userResponse, programsResponse] = await Promise.all([
        apiClient.get<{ user: ApiClientUserDetails }>(`/users/${idUser}`),
        apiClient.get<{ enrollments: ApiClientProgramEnrollment[] }>(
          `/clients/${idUser}/programs`,
        ),
      ])

      return mapClientProfile(
        userResponse.data.user,
        programsResponse.data.enrollments,
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo obtener el perfil del cliente.')
    }
  }

  async updateProfile(
    idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    try {
      const [userResponse, programsResponse] = await Promise.all([
        apiClient.patch<{ user: ApiClientUserDetails }>(`/users/${idUser}`, input),
        apiClient.get<{ enrollments: ApiClientProgramEnrollment[] }>(
          `/clients/${idUser}/programs`,
        ),
      ])

      return mapClientProfile(
        userResponse.data.user,
        programsResponse.data.enrollments,
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo actualizar el perfil.')
    }
  }

  async deactivateAccount(idUser: number): Promise<void> {
    try {
      await apiClient.patch(`/users/${idUser}/deactivate`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo desactivar la cuenta.')
    }
  }

  async getRoutines(): Promise<ClientRoutine[]> {
    try {
      const firstPage = await apiClient
        .get<ApiRoutinePage>('/routines', {
          params: { page: 1, limit: PAGE_SIZE },
        })
        .then((response) => response.data)

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) =>
            apiClient
              .get<ApiRoutinePage>('/routines', {
                params: { page: index + 2, limit: PAGE_SIZE },
              })
              .then((response) => response.data),
        ),
      )

      const summaries = [firstPage, ...remainingPages].flatMap(
        (page) => page.routines,
      )
      const details = await Promise.all(
        summaries.map((routine) =>
          apiClient
            .get<{ routine: ApiRoutineDetail }>(`/routines/${routine.id}`, {
              params: { blocks: true },
            })
            .then((response) => response.data.routine)
            .catch(() => null),
        ),
      )

      const mapped = summaries.map((summary, index) =>
        mapClientRoutine(summary, details[index] ?? null),
      )

      this.cachedRoutines = mapped
      return mapped
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar tus rutinas asignadas.')
    }
  }

  async getEligibleTrainersForRoutine(
    routineId: number,
  ): Promise<TrainerOption[]> {
    try {
      const response = await apiClient.get<{
        trainers: ApiAdjustmentTrainerOption[]
      }>(`/routines/${routineId}/adjustment-trainers`)

      return response.data.trainers.map(mapTrainerOption)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar los entrenadores elegibles para esta rutina.',
      )
    }
  }

  async getAdjustmentRequests(): Promise<RoutineAdjustmentRequest[]> {
    try {
      const response = await apiClient.get<{ items: ApiAdjustmentRequest[] }>(
        '/adjustment-requests',
        { params: { page: 1, limit: PAGE_SIZE } },
      )
      return response.data.items.map(mapAdjustmentRequest)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar tus solicitudes de ajuste.',
      )
    }
  }

  async requestRoutineAdjustment(
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    try {
      const response = await apiClient.post<{ request: ApiAdjustmentRequest }>(
        '/adjustment-requests',
        {
          routineId: input.routineId,
          trainerId: input.trainerId,
          ...(input.reason ? { reason: input.reason } : {}),
        },
      )
      return mapAdjustmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo registrar la solicitud de ajuste.',
      )
    }
  }

  async cancelAdjustmentRequest(
    requestId: number,
  ): Promise<RoutineAdjustmentRequest> {
    try {
      const response = await apiClient.patch<{ request: ApiAdjustmentRequest }>(
        `/adjustment-requests/${requestId}`,
        { state: 'Cancelada' },
      )
      return mapAdjustmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(error, 'No se pudo cancelar la solicitud.')
    }
  }

  async getSessions(idUser: number): Promise<WorkoutSession[]> {
    try {
      const firstPage = await apiClient
        .get<ApiTrainingSessionPage>('/sessions', {
          params: { clientId: idUser, page: 1, limit: PAGE_SIZE },
        })
        .then((response) => response.data)

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) =>
            apiClient
              .get<ApiTrainingSessionPage>('/sessions', {
                params: { clientId: idUser, page: index + 2, limit: PAGE_SIZE },
              })
              .then((response) => response.data),
        ),
      )

      const intensityByExerciseId = this.buildExerciseIntensityMap()
      return [firstPage, ...remainingPages]
        .flatMap((page) => page.items)
        .map((session) => mapTrainingSession(session, intensityByExerciseId))
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar las sesiones.')
    }
  }

  async logSession(
    _idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    try {
      const observations = input.overallNotes?.trim()
      const response = await apiClient.post<{ session: ApiTrainingSession }>(
        '/sessions',
        {
          routineId: input.routineId,
          durationMinutes: input.durationMinutes,
          ...(observations ? { observations } : {}),
          exercises: input.exerciseResults.map((result) => {
            const notes = result.notes?.trim()
            return {
              exerciseId: result.exerciseId,
              completed: result.completed,
              ...(notes ? { notes } : {}),
            }
          }),
        },
      )

      return mapTrainingSession(
        response.data.session,
        this.buildExerciseIntensityMap(),
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo registrar la sesión.')
    }
  }

  async getProgressReport(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ClientProgressReport> {
    try {
      const commonParams = {
        clientId: idUser,
        ...(programId !== undefined ? { programId } : {}),
        ...(routineId !== undefined ? { routineId } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      }

      const [progressRes, performanceRes, sessionsRes] = await Promise.all([
        apiClient.get<ApiProgressReport>('/report/progress', {
          params: { ...commonParams, recentLimit: PROGRESS_RECENT_LIMIT },
        }),
        apiClient.get<ApiRoutinePerformanceReport>(
          '/report/routine-performance',
          { params: commonParams },
        ),
        apiClient
          .get<ApiTrainingSessionPage>('/sessions', {
            params: { ...commonParams, page: 1, limit: PROGRESS_RECENT_LIMIT },
          })
          .then((response) => response.data.items)
          .catch(() => []),
      ])

      return mapClientProgressReport(
        progressRes.data,
        performanceRes.data,
        sessionsRes,
        programId,
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar el reporte de progreso.')
    }
  }

  downloadProgressReportPdf(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
    fallbackFileName = 'MatCom-Reporte-Progreso',
  ): Promise<void> {
    return downloadReportPdf(
      '/report/progress',
      {
        clientId: idUser,
        programId,
        routineId,
        dateFrom,
        dateTo,
        recentLimit: PROGRESS_RECENT_LIMIT,
      },
      fallbackFileName,
    )
  }

  private buildExerciseIntensityMap(): Map<number, IntensityLevel> {
    const intensities = new Map<number, IntensityLevel>()
    for (const routine of this.cachedRoutines) {
      collectIntensitiesFromBlocks(routine.blocks, intensities)
    }
    return intensities
  }

  async getGymPrograms(): Promise<GymProgram[]> {
    try {
      const firstPage = await apiClient
        .get<ApiProgramPage>('/programs', {
          params: { page: 1, limit: PAGE_SIZE },
        })
        .then((response) => response.data)

      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) =>
            apiClient
              .get<ApiProgramPage>('/programs', {
                params: { page: index + 2, limit: PAGE_SIZE },
              })
              .then((response) => response.data),
        ),
      )

      const programs: ApiProgram[] = [firstPage, ...remainingPages].flatMap(
        (page) => page.programs,
      )
      return programs.map(mapGymProgram)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar los programas del gimnasio.',
      )
    }
  }

  async getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]> {
    try {
      const response = await apiClient.get<{ requests: ApiEnrollmentRequest[] }>(
        '/request/training_program',
      )
      return response.data.requests.map(mapEnrollmentRequest)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar tus solicitudes de inscripción.',
      )
    }
  }

  async getAvailableRoutinesForProgram(
    programId: number,
  ): Promise<AvailableProgramRoutine[]> {
    try {
      const response = await apiClient.get<ApiProgramRoutinesPage>(
        `/programs/${programId}/routines`,
        {
          params: {
            assignment: 'not_assigned',
            validationStatus: 'Aprobada',
            page: 1,
            limit: PAGE_SIZE,
          },
        },
      )
      return response.data.routines.map((routine) =>
        mapAvailableProgramRoutine(
          routine,
          programId,
          response.data.program.name,
        ),
      )
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar las rutinas disponibles del programa.',
      )
    }
  }

  async getRoutineAssignmentRequests(): Promise<ClientRoutineAssignmentRequest[]> {
    try {
      const response = await apiClient.get<{
        requests: ApiRoutineAssignmentRequest[]
      }>('/request/routine_assignment')
      return response.data.requests.map(mapRoutineAssignmentRequest)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron cargar tus solicitudes de asignación de rutina.',
      )
    }
  }

  async requestProgramEnrollment(
    clientId: number,
    programId: number,
  ): Promise<ProgramEnrollmentRequest> {
    try {
      const response = await apiClient.post<{ request: ApiEnrollmentRequest }>(
        '/request/training_program',
        { clientId, programId },
      )
      return mapEnrollmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo enviar la solicitud de inscripción.',
      )
    }
  }

  async requestProgramStateChange(
    clientId: number,
    programId: number,
    state: 'Activo' | 'Inactivo',
  ): Promise<ProgramEnrollmentRequest> {
    try {
      const response = await apiClient.patch<{
        request?: ApiEnrollmentRequest
      }>(`/clients/${clientId}/programs/${programId}`, { state })

      if (!response.data.request) {
        throw new Error(
          'La respuesta del servidor no incluyó la solicitud pendiente.',
        )
      }

      return mapEnrollmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(
        error,
        state === 'Inactivo'
          ? 'No se pudo solicitar la baja del programa.'
          : 'No se pudo solicitar la reincorporación al programa.',
      )
    }
  }

  async cancelEnrollmentRequest(requestId: number): Promise<void> {
    try {
      await apiClient.delete(`/request/training_program/${requestId}`)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo cancelar la solicitud de inscripción.',
      )
    }
  }

  async requestRoutineAssignment(
    clientId: number,
    routineId: number,
  ): Promise<ClientRoutineAssignmentRequest> {
    try {
      const response = await apiClient.post<{
        request: ApiRoutineAssignmentRequest
      }>('/request/routine_assignment', { clientId, routineId })
      return mapRoutineAssignmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo enviar la solicitud de asignación de rutina.',
      )
    }
  }

  async cancelRoutineAssignmentRequest(requestId: number): Promise<void> {
    try {
      await apiClient.delete(`/request/routine_assignment/${requestId}`)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo cancelar la solicitud de asignación de rutina.',
      )
    }
  }

  async getExerciseAbandonmentReport(
    programId?: number,
  ): Promise<ExerciseAbandonmentReport> {
    try {
      const response = await apiClient.get<ApiExerciseAbandonmentReport>(
        '/report/exercise-abandonment',
        { params: programId !== undefined ? { programId } : {} },
      )
      return mapExerciseAbandonmentReport(response.data)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo cargar el reporte de abandono de ejercicios.',
      )
    }
  }
}