import apiClient from '../../http/apiClient'
import type { ProgramRepository } from '../../../application/ports/ProgramRepository'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'
import {
  mapProgram,
  type ApiProgram,
  type ApiProgramDetail,
  type ApiProgramPage,
  type ApiTrainerPrograms,
} from '../shared/httpMappers'

/** Tamaño máximo de página aceptado por GET /programs. */
const PROGRAMS_PAGE_SIZE = 100

/**
 * Adaptador HTTP del catálogo de programas de entrenamiento.
 *
 * GET /programs devuelve { programs, page, limit, total, totalPages }.
 * GET /trainers/:id/programs devuelve los permisos del entrenador en cada
 * programa; se combinan por `programId`.
 */
export class HttpProgramRepository implements ProgramRepository {
  async getAll(trainerId?: number): Promise<TrainingProgramSummary[]> {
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
  }

  async getMuscleGroups(programId: number): Promise<MuscleGroup[]> {
    const { program } = await apiClient
      .get<{ program: ApiProgramDetail }>(`/programs/${programId}`)
      .then((response) => response.data)

    return program.muscleGroups.map((group) => ({
      id: group.groupId,
      name: group.name,
    }))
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
