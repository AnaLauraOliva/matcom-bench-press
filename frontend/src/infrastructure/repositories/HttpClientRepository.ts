import apiClient from '../http/apiClient'
import type { ClientRepository } from '../../application/ports/ClientRepository'
import type {
  ClientProfile,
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
import { intensityToApi } from './httpMappers'
import {
  mapAdjustmentRequest,
  mapClientProfile,
  mapClientProgressReport,
  mapClientRoutine,
  mapTrainerOption,
  mapWorkoutSession,
  type ApiAdjustmentRequest,
  type ApiClientProfile,
  type ApiClientProgressReport,
  type ApiClientRoutine,
  type ApiTrainerOption,
  type ApiWorkoutSession,
} from './clientMappers'

/**
 * Adaptador HTTP del módulo de cliente.
 *
 * Contratos esperados del backend:
 * - GET    /clients/:id/profile
 * - PUT    /clients/:id/profile
 * - PATCH  /clients/:id/deactivate
 * - GET    /clients/:id/routines
 * - GET    /clients/:id/sessions
 * - POST   /clients/:id/sessions
 * - GET    /trainers
 * - GET    /clients/:id/adjustments
 * - POST   /clients/:id/adjustments
 * - GET    /clients/:id/progress?programId=
 */
export class HttpClientRepository implements ClientRepository {
  async getProfileById(idUser: number): Promise<ClientProfile> {
    const response = await apiClient.get<{ client: ApiClientProfile }>(
      `/clients/${idUser}/profile`,
    )
    return mapClientProfile(response.data.client)
  }

  async updateProfile(
    idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    const response = await apiClient.put<{ client: ApiClientProfile }>(
      `/clients/${idUser}/profile`,
      input,
    )
    return mapClientProfile(response.data.client)
  }

  async deactivateAccount(idUser: number): Promise<void> {
    await apiClient.patch(`/clients/${idUser}/deactivate`)
  }

  async getRoutines(idUser: number): Promise<ClientRoutine[]> {
    const response = await apiClient.get<{ routines: ApiClientRoutine[] }>(
      `/clients/${idUser}/routines`,
    )
    return response.data.routines.map(mapClientRoutine)
  }

  async getSessions(idUser: number): Promise<WorkoutSession[]> {
    const response = await apiClient.get<{ sessions: ApiWorkoutSession[] }>(
      `/clients/${idUser}/sessions`,
    )
    return response.data.sessions.map(mapWorkoutSession)
  }

  async logSession(
    idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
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
  }

  async getAvailableTrainers(): Promise<TrainerOption[]> {
    const response = await apiClient.get<{ trainers: ApiTrainerOption[] }>('/trainers')
    return response.data.trainers.map(mapTrainerOption)
  }

  async getAdjustmentRequests(
    idUser: number,
  ): Promise<RoutineAdjustmentRequest[]> {
    const response = await apiClient.get<{ requests: ApiAdjustmentRequest[] }>(
      `/clients/${idUser}/adjustments`,
    )
    return response.data.requests.map(mapAdjustmentRequest)
  }

  async requestRoutineAdjustment(
    idUser: number,
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    const response = await apiClient.post<{ request: ApiAdjustmentRequest }>(
      `/clients/${idUser}/adjustments`,
      input,
    )
    return mapAdjustmentRequest(response.data.request)
  }

  async getProgressReport(
    idUser: number,
    programId?: number,
  ): Promise<ClientProgressReport> {
    const response = await apiClient.get<{ report: ApiClientProgressReport }>(
      `/clients/${idUser}/progress`,
      {
        params: programId ? { programId } : undefined,
      },
    )
    return mapClientProgressReport(response.data.report)
  }
}