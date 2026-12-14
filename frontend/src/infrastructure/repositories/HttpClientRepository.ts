import axios from 'axios'

import apiClient from '../http/apiClient'
import type { ClientRepository } from '../../application/ports/ClientRepository'
import type {
  ClientProfile,
  GymProgram,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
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
  mapBackendProgressReport,
  mapClientProfile,
  mapClientRoutine,
  mapGymProgram,
  mapTrainerOption,
  mapTrainingSession,
  type ApiAdjustmentRequest,
  type ApiAdjustmentTrainerOption,
  type ApiClientProgramEnrollment,
  type ApiClientUserDetails,
  type ApiGymProgram,
  type ApiProgressReportResponse,
  type ApiRoutinePerformanceResponse,
  type ApiTrainingSession,
} from './clientMappers'

type ApiClientRoutineSummary = ApiRoutineSummary & {
  creatorSpecialty?: string
  assignmentState?: 'Activo' | 'Inactivo' | 'Completado'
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
 * Adaptador HTTP conectado 100% a los endpoints reales del backend:
 * - GET/PATCH /api/users/:id y PATCH /api/users/:id/deactivate
 * - GET /api/clients/:id/programs y GET /api/programs
 * - GET /api/routines (con `active` / `assignmentState`) y GET /api/routines/:id?blocks=true
 * - GET /api/routines/:id/adjustment-trainers
 * - GET/POST /api/adjustment-requests y PATCH /api/adjustment-requests/:id
 * - POST /api/sessions y GET /api/sessions
 * - GET /api/report/progress y GET /api/report/routine-performance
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
        const isActive =
          summary.active ??
          (summary.assignmentState !== undefined
            ? summary.assignmentState === 'Activo'
            : index === 0)

        return mapClientRoutine(
          summary,
          details[index] ?? null,
          summary.creatorSpecialty ?? '',
          isActive,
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
  ): Promise<ClientProgressReport> {
    try {
      const sharedParams = {
        clientId: idUser,
        ...(programId !== undefined ? { programId } : {}),
        ...(routineId !== undefined ? { routineId } : {}),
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
}