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
import {
  intensityToApi,
  type ApiRoutineDetail,
  type ApiRoutinePage,
  type ApiRoutineSummary,
} from './httpMappers'
import {
  buildProgressReportFromSessions,
  mapAdjustmentRequest,
  mapClientProfile,
  mapClientRoutine,
  mapGymProgram,
  mapTrainerOption,
  mapWorkoutSession,
  type ApiAdjustmentRequest,
  type ApiAdjustmentTrainerOption,
  type ApiClientProgramEnrollment,
  type ApiClientUserDetails,
  type ApiGymProgram,
  type ApiWorkoutSession,
} from './clientMappers'

type ApiClientRoutineSummary = ApiRoutineSummary & {
  creatorSpecialty?: string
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

function isRouteNotImplemented(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404
}

/**
 * Adaptador HTTP conectado a los endpoints reales del backend:
 * - GET/PATCH /api/users/:id y PATCH /api/users/:id/deactivate
 * - GET /api/clients/:id/programs y GET /api/programs
 * - GET /api/routines y GET /api/routines/:id?blocks=true
 * - GET /api/routines/:id/adjustment-trainers
 * - GET/POST /api/adjustment-requests y PATCH /api/adjustment-requests/:id
 * - Sesiones y reportes: usa endpoints cuando existan y respaldo local ante 404.
 */
export class HttpClientRepository implements ClientRepository {
  private fallbackSessions: WorkoutSession[] = []
  private cachedRoutines: ClientRoutine[] = []
  private cachedEnrollments: ApiClientProgramEnrollment[] = []

  async getProfileById(idUser: number): Promise<ClientProfile> {
    try {
      const [userResponse, programsResponse] = await Promise.all([
        apiClient.get<{ user: ApiClientUserDetails }>(`/users/${idUser}`),
        apiClient.get<{ enrollments: ApiClientProgramEnrollment[] }>(
          `/clients/${idUser}/programs`,
        ),
      ])

      this.cachedEnrollments = programsResponse.data.enrollments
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

      this.cachedEnrollments = programsResponse.data.enrollments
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

      const mapped = summaries.map((summary, index) =>
        mapClientRoutine(
          summary,
          details[index] ?? null,
          summary.creatorSpecialty ?? '',
          index === 0,
        ),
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
      const response = await apiClient.get<{ sessions: ApiWorkoutSession[] }>(
        `/clients/${idUser}/sessions`,
      )
      return response.data.sessions.map(mapWorkoutSession)
    } catch (error) {
      if (isRouteNotImplemented(error)) {
        return [...this.fallbackSessions]
      }
      throw extractApiError(error, 'No se pudieron cargar las sesiones.')
    }
  }

  async logSession(
    idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    try {
      const response = await apiClient.post<{ session: ApiWorkoutSession }>(
        `/clients/${idUser}/sessions`,
        {
          routineId: input.routineId,
          durationMinutes: input.durationMinutes,
          overallNotes: input.overallNotes,
          exerciseResults: input.exerciseResults.map((result) => ({
            ...result,
            intensity: intensityToApi[result.intensity],
          })),
        },
      )
      return mapWorkoutSession(response.data.session)
    } catch (error) {
      if (isRouteNotImplemented(error)) {
        const routine = this.cachedRoutines.find(
          (item) => item.id === input.routineId,
        )
        const completedCount = input.exerciseResults.filter(
          (item) => item.completed,
        ).length
        const localSession: WorkoutSession = {
          id: Math.max(0, ...this.fallbackSessions.map((item) => item.id)) + 1,
          routineId: input.routineId,
          routineName: routine?.name ?? `Rutina #${input.routineId}`,
          programName: routine?.programNames[0] ?? 'Programa asignado',
          executedAt: new Date().toISOString().slice(0, 10),
          durationMinutes: input.durationMinutes,
          completionRate: Math.round(
            (completedCount / input.exerciseResults.length) * 100,
          ),
          overallNotes: input.overallNotes,
          exerciseResults: input.exerciseResults,
        }
        this.fallbackSessions = [localSession, ...this.fallbackSessions]
        return localSession
      }
      throw extractApiError(error, 'No se pudo registrar la sesión.')
    }
  }

  async getProgressReport(
    idUser: number,
    programId?: number,
    routineId?: number,
  ): Promise<ClientProgressReport> {
    try {
      const response = await apiClient.get<{ report: ClientProgressReport }>(
        `/clients/${idUser}/progress`,
        {
          params: {
            ...(programId !== undefined ? { programId } : {}),
            ...(routineId !== undefined ? { routineId } : {}),
          },
        },
      )
      return response.data.report
    } catch (error) {
      if (isRouteNotImplemented(error)) {
        const programName = programId
          ? this.cachedEnrollments.find((item) => item.programId === programId)
              ?.programName
          : undefined
        return buildProgressReportFromSessions(
          this.fallbackSessions,
          programName,
          routineId,
        )
      }
      throw extractApiError(error, 'No se pudo cargar el reporte de progreso.')
    }
  }
}