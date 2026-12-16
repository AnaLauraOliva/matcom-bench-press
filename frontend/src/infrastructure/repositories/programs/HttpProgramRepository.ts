import apiClient from '../../http/apiClient'
import type { ProgramRepository } from '../../../application/ports/ProgramRepository'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type {
  AdminEnrollClientInput,
  CreateProgramInput,
  SetTrainerProgramPermissionsInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../../domain/entities/TrainingProgram'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import {
  mapProgram,
  type ApiProgram,
  type ApiProgramDetail,
  type ApiProgramPage,
  type ApiTrainerPrograms,
} from '../shared/httpMappers'

/** Tamaño máximo de página aceptado por GET /programs. */
const PROGRAMS_PAGE_SIZE = 100

type ApiEnrollmentRequest = {
  id: number
  clientId: number
  clientName: string
  programId: number
  programName: string
  date: string
  type: 'ASIGNAR' | 'REASIGNAR' | 'DESASIGNAR'
}

function extractApiError(error: unknown, fallback: string): Error {
  return new Error(getApiErrorMessage(error, fallback))
}

/**
 * Adaptador HTTP del catálogo y gestión de programas de entrenamiento.
 */
export class HttpProgramRepository implements ProgramRepository {
  async getAll(trainerId?: number): Promise<TrainingProgramSummary[]> {
    try {
      const [programs, trainerPrograms] = await Promise.all([
        this.fetchAllPrograms(),
        trainerId === undefined
          ? Promise.resolve<ApiTrainerPrograms['programs']>([])
          : this.fetchTrainerPrograms(trainerId),
      ])
      const permissionsById = new Map(
        trainerPrograms.map((program) => [program.programId, program.permissions]),
      )

      return programs.map((program) =>
        mapProgram(program, permissionsById.get(program.programId)),
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudo cargar la lista de programas.')
    }
  }

  async getMuscleGroups(programId: number): Promise<MuscleGroup[]> {
    try {
      const { program } = await apiClient
        .get<{ program: ApiProgramDetail }>(`/programs/${programId}`)
        .then((response) => response.data)

      return program.muscleGroups.map((group) => ({
        id: group.groupId,
        name: group.name,
      }))
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar los grupos musculares del programa.')
    }
  }

  async createProgram(input: CreateProgramInput): Promise<TrainingProgramSummary> {
    try {
      const response = await apiClient.post<{ program: ApiProgramDetail }>(
        '/programs',
        {
          name: input.name.trim(),
          objective: input.objective.trim(),
          description: input.description.trim(),
          muscleGroupIds: input.muscleGroupIds,
        },
      )
      const detail = response.data.program
      return {
        id: detail.programId,
        name: detail.name,
        active: detail.active,
        objective: detail.objective,
        description: detail.description,
        enrolledClientsCount: detail.enrolledClientsCount,
        routineCount: detail.routineCount,
        canGenerate: detail.permissions?.canGenerate ?? false,
        canValidate: detail.permissions?.canValidate ?? false,
        muscleGroups: detail.muscleGroups.map((g) => ({ id: g.groupId, name: g.name })),
      }
    } catch (error) {
      throw extractApiError(error, 'No se pudo crear el programa de entrenamiento.')
    }
  }

  async updateProgram(
    programId: number,
    input: UpdateProgramInput,
  ): Promise<TrainingProgramSummary> {
    try {
      const payload: Record<string, unknown> = {}
      if (input.name !== undefined) payload.name = input.name.trim()
      if (input.objective !== undefined) payload.objective = input.objective.trim()
      if (input.description !== undefined) payload.description = input.description.trim()
      if (input.active !== undefined) payload.active = input.active
      if (input.muscleGroupIds !== undefined) payload.muscleGroupIds = input.muscleGroupIds

      const response = await apiClient.patch<{ program: ApiProgramDetail }>(
        `/programs/${programId}`,
        payload,
      )
      const detail = response.data.program
      return {
        id: detail.programId,
        name: detail.name,
        active: detail.active,
        objective: detail.objective,
        description: detail.description,
        enrolledClientsCount: detail.enrolledClientsCount,
        routineCount: detail.routineCount,
        canGenerate: detail.permissions?.canGenerate ?? false,
        canValidate: detail.permissions?.canValidate ?? false,
        muscleGroups: detail.muscleGroups.map((g) => ({ id: g.groupId, name: g.name })),
      }
    } catch (error) {
      throw extractApiError(error, 'No se pudo actualizar el programa de entrenamiento.')
    }
  }

  async setTrainerPermissions(
    input: SetTrainerProgramPermissionsInput,
  ): Promise<void> {
    try {
      await apiClient.patch(
        `/programs/${input.programId}/trainers/${input.trainerId}`,
        {
          canGenerate: input.canGenerate,
          canValidate: input.canValidate,
        },
      )
    } catch (error) {
      throw extractApiError(error, 'No se pudieron actualizar los permisos del entrenador.')
    }
  }

  async enrollClient(input: AdminEnrollClientInput): Promise<void> {
    try {
      const payload: Record<string, unknown> = { clientId: input.clientId }
      if (input.state !== undefined) payload.state = input.state

      await apiClient.post(`/programs/${input.programId}/clients`, payload)
    } catch (error) {
      throw extractApiError(error, 'No se pudo registrar la inscripción del cliente.')
    }
  }

  async getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]> {
    try {
      const response = await apiClient.get<{ requests: ApiEnrollmentRequest[] }>(
        '/request/training_program',
      )
      return response.data.requests.map((req) => ({
        id: req.id,
        clientId: req.clientId,
        clientName: req.clientName,
        programId: req.programId,
        programName: req.programName,
        date: req.date.slice(0, 10),
        type: req.type,
      }))
    } catch (error) {
      throw extractApiError(error, 'No se pudieron cargar las solicitudes de inscripción.')
    }
  }

  async rejectEnrollmentRequest(requestId: number): Promise<void> {
    try {
      await apiClient.delete(`/request/training_program/${requestId}`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo rechazar la solicitud de inscripción.')
    }
  }

  private async fetchAllPrograms(): Promise<ApiProgram[]> {
    const firstPage = await this.fetchPage(1)
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchPage(index + 2),
      ),
    )

    return [firstPage, ...remainingPages].flatMap((page) => page.programs)
  }

  private fetchPage(page: number): Promise<ApiProgramPage> {
    return apiClient
      .get<ApiProgramPage>('/programs', {
        params: { page, limit: PROGRAMS_PAGE_SIZE },
      })
      .then((response) => response.data)
  }

  private fetchTrainerPrograms(trainerId: number): Promise<ApiTrainerPrograms['programs']> {
    return apiClient
      .get<ApiTrainerPrograms>(`/trainers/${trainerId}/programs`)
      .then((response) => response.data.programs)
  }
}