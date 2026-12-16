import type { PopularExercisesReportQuery } from '../../../domain/entities/PopularExercisesReport'
import type { PopularExercisesReportRepository } from '../../ports/PopularExercisesReportRepository'

/** Obtiene el reporte de ejercicios populares de un programa. */
export class GetPopularExercisesReport {
  private readonly repository: PopularExercisesReportRepository

  constructor(repository: PopularExercisesReportRepository) {
    this.repository = repository
  }

  execute(query: PopularExercisesReportQuery) {
    return this.repository.getReport(query)
  }
}
