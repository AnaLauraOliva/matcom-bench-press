import type { PopularExercisesReportQuery } from '../../../domain/entities/PopularExercisesReport'
import type { PopularExercisesReportRepository } from '../../ports/PopularExercisesReportRepository'

/** Descarga el PDF del reporte de ejercicios populares. */
export class DownloadPopularExercisesReportPdf {
  private readonly repository: PopularExercisesReportRepository

  constructor(repository: PopularExercisesReportRepository) {
    this.repository = repository
  }

  execute(query: PopularExercisesReportQuery) {
    return this.repository.exportPdf(query)
  }
}
