import apiClient from '../../http/apiClient'
import type { ManualRoutineInput, RoutineRepository } from '../../../application/ports/RoutineRepository'
import type { RoutineStructure, RoutineSummary } from '../../../domain/entities/Routine'
import {
  mapRoutine,
  mapRoutineStructure,
  type ApiRoutineDetail,
  type ApiRoutinePage,
} from '../shared/httpMappers'

/** Tamaño máximo de página aceptado por GET /routines. */
const ROUTINES_PAGE_SIZE = 100

/**
 * Adaptador HTTP de las rutinas visibles y de su estructura.
 *
 * - GET /routines devuelve { routines, page, limit, total, totalPages }.
 * - GET /routines/:id?blocks=true devuelve { routine } con los bloques.
 */
export class HttpRoutineRepository implements RoutineRepository {
  async getAll(): Promise<RoutineSummary[]> {
    const firstPage = await this.fetchPage(1)
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchPage(index + 2),
      ),
    )

    return [firstPage, ...remainingPages]
      .flatMap((page) => page.routines)
      .map(mapRoutine)
  }

  async getStructure(routineId: number): Promise<RoutineStructure> {
    const response = await apiClient.get<{ routine: ApiRoutineDetail }>(
      `/routines/${routineId}`,
      { params: { blocks: true } },
    )

    return mapRoutineStructure(response.data.routine)
  }

  async createManualRoutine(input: ManualRoutineInput): Promise<number> {
    const response = await apiClient.post<{ routine: { id: number } }>(
      '/routines/manual',
      input,
    )
    return response.data.routine.id
  }

  async updateManualRoutine(
    routineId: number,
    input: ManualRoutineInput,
  ): Promise<void> {
    await apiClient.put(`/routines/${routineId}`, input)
  }

  async delete(routineId: number): Promise<void> {
    await apiClient.delete(`/routines/${routineId}`)
  }

  private fetchPage(page: number): Promise<ApiRoutinePage> {
    return apiClient
      .get<ApiRoutinePage>('/routines', {
        params: { page, limit: ROUTINES_PAGE_SIZE },
      })
      .then((response) => response.data)
  }
}
