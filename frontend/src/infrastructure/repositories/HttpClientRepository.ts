import axios from 'axios'

import apiClient from '../http/apiClient'
import type { ClientRepository } from '../../application/ports/ClientRepository'
import type {
  ClientProfile,
  GymProgram,
  ProgramEnrollmentRequest,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ClientRoutineAssignmentState,
  ExerciseAbandonmentReport,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import type {
  ApiRoutineDetail,
  ApiRoutinePage,
  ApiRoutineSummary,
} from './httpMappers'
import {
  mapAdjustmentRequest,
  mapAvailableProgramRoutine,
  mapBackendProgressReport,
  mapClientProfile,
  mapClientRoutine,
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
  type ApiExerciseAbandonmentResponse,
  type ApiGymProgram,
  type ApiProgressReportResponse,
  type ApiRoutineAssignmentRequest,
  type ApiRoutinePerformanceResponse,
  type ApiTrainingSession,
} from './clientMappers'

type ApiClientRoutineSummary = ApiRoutineSummary & {
  creatorSpecialty?: string
  assignmentState?: ClientRoutineAssignmentState
  active?: boolean
}

type ApiClientRoutinePage = Omit<ApiRoutinePage, 'routines'> & {
  routines: ApiClientRoutineSummary[]
}

function extractApiError(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    const apiMessage = (
      error.response?.data as { error?: { message?: string } } | undefined
    )?.error?.message
    if (apiMessage) return new Error(apiMessage)
  }
  return error instanceof Error ? error : new Error(fallback)
}

/**
 * Adaptador HTTP conectado 100% a los endpoints reales del backend.
 */
export class HttpClientRepository implements ClientRepository {
  private routineProgramsById = new Map<number, string>()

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

  async getGymPrograms(): Promise<GymProgram[]> {
    try {
      const response = await apiClient.get<{ programs: ApiGymProgram[] }>(
        '/programs',
        { params: { page: 1, limit: 100 } },
      )
      return response.data.programs.map(mapGymProgram)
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
      const response = await apiClient.patch<{ request: ApiEnrollmentRequest }>(
        `/clients/${clientId}/programs/${programId}`,
        { state },
      )
      return mapEnrollmentRequest(response.data.request)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo enviar la solicitud de cambio de estado.',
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

  async updateProfile(
    idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    try {
      const payload = {
        name: input.name,
        email: input.email,
        phone: input.phone,
        age: input.age,
        gender: input.gender,
        idLocation: input.idLocation,
        ...(input.password ? { password: input.password } : {}),
      }

      const [userResponse, programsResponse] = await Promise.all([
        apiClient.patch<{ user: ApiClientUserDetails }>(
          `/users/${idUser}`,
          payload,
        ),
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
      const pageResponse = await apiClient.get<ApiClientRoutinePage>(
        '/routines',
        { params: { page: 1, limit: 100 } },
      )

      const summaries = pageResponse.data.routines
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

      const mapped = summaries.map((summary, index) => {
        const assignmentState = summary.assignmentState
        const isActive =
          summary.active ??
          (assignmentState !== undefined
            ? assignmentState === 'Activo'
            : index === 0)

        return mapClientRoutine(
          summary,
          details[index] ?? null,
          summary.creatorSpecialty ?? '',
          isActive,
          assignmentState,
        )
      })

      this.routineProgramsById = new Map(
        mapped.map((routine) => [
          routine.id,
          routine.programNames.join(', ') || 'Programa asignado',
        ]),
      )
      return mapped
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar tus rutinas asignadas.')
    }
  }

  async getAvailableRoutinesForProgram(
    programId: number,
  ): Promise<AvailableProgramRoutine[]> {
    try {
      const response = await apiClient.get<{ routines: ApiRoutineSummary[] }>(
        `/programs/${programId}/routines`,
        {
          params: {
            assignment: 'not_assigned',
            validationStatus: 'Aprobada',
            limit: 100,
          },
        },
      )
      return response.data.routines.map(mapAvailableProgramRoutine)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudieron consultar las rutinas disponibles del programa.',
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
        'No se pudieron cargar tus solicitudes de asignación de rutinas.',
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
        'No se pudo cancelar la solicitud de asignación.',
      )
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
        { params: { page: 1, limit: 100 } },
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
      const response = await apiClient.get<{ items: ApiTrainingSession[] }>(
        '/sessions',
        { params: { clientId: idUser, page: 1, limit: 100 } },
      )
      return response.data.items.map(mapTrainingSession)
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar tus sesiones.')
    }
  }

  async logSession(
    _idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    try {
      const response = await apiClient.post<{ session: ApiTrainingSession }>(
        '/sessions',
        {
          routineId: input.routineId,
          ...(input.date ? { date: input.date } : {}),
          durationMinutes: input.durationMinutes,
          ...(input.overallNotes ? { observations: input.overallNotes } : {}),
          exercises: input.exerciseResults.map((result) => ({
            exerciseId: result.exerciseId,
            completed: result.completed,
            ...(result.notes ? { notes: result.notes } : {}),
          })),
        },
      )
      return mapTrainingSession(response.data.session)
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
      const sharedParams = {
        clientId: idUser,
        ...(programId !== undefined ? { programId } : {}),
        ...(routineId !== undefined ? { routineId } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      }

      const [progressResponse, performanceResponse] = await Promise.all([
        apiClient.get<ApiProgressReportResponse>('/report/progress', {
          params: { ...sharedParams, recentLimit: 50 },
        }),
        apiClient.get<ApiRoutinePerformanceResponse>(
          '/report/routine-performance',
          { params: sharedParams },
        ),
      ])

      return mapBackendProgressReport(
        progressResponse.data,
        performanceResponse.data,
        this.routineProgramsById,
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar el reporte de progreso.')
    }
  }

  async getExerciseAbandonmentReport(
    programId?: number,
  ): Promise<ExerciseAbandonmentReport> {
    try {
      const response = await apiClient.get<ApiExerciseAbandonmentResponse>(
        '/report/exercise-abandonment',
        {
          params: {
            limit: 10,
            ...(programId !== undefined ? { programId } : {}),
          },
        },
      )
      return mapExerciseAbandonmentReport(response.data)
    } catch (error) {
      throw extractApiError(
        error,
        'No se pudo cargar el reporte de ejercicios con mayor abandono.',
      )
    }
  }
}