import apiClient from '../http/apiClient'
import type { ProgramRepository } from '../../application/ports/ProgramRepository'
import type { TrainingProgramSummary } from '../../domain/entities/TrainingProgram'
import { mapProgram, type ApiProgramPage } from './httpMappers'

/** Tamaño máximo de página aceptado por GET /programs. */
const PROGRAMS_PAGE_SIZE = 100

/**
 * Adaptador HTTP del catálogo de programas de entrenamiento.
 *
 * GET /programs devuelve { programs, page, limit, total, totalPages }.
 */
export class HttpProgramRepository implements ProgramRepository {
  async getAll(): Promise<TrainingProgramSummary[]> {
    const firstPage = await this.fetchPage(1)
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchPage(index + 2),
      ),
    )

    return [firstPage, ...remainingPages]
      .flatMap((page) => page.programs)
      .map(mapProgram)
  }

  private fetchPage(page: number): Promise<ApiProgramPage> {
    return apiClient
      .get<ApiProgramPage>('/programs', {
        params: { page, limit: PROGRAMS_PAGE_SIZE },
      })
      .then((response) => response.data)
  }
}
