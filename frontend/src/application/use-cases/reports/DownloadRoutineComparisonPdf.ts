import type { RoutineComparisonPdf } from '../../../domain/entities/RoutineComparison'
import type { RoutineComparisonRepository } from '../../ports/RoutineComparisonRepository'

/** Descarga el PDF comparativo de rutinas que genera el backend. */
export class DownloadRoutineComparisonPdf {
  private readonly repository: RoutineComparisonRepository

  constructor(repository: RoutineComparisonRepository) {
    this.repository = repository
  }

  /** Exporta la comparación de las rutinas indicadas. */
  execute(routineIds: readonly number[]): Promise<RoutineComparisonPdf> {
    return this.repository.exportPdf(routineIds)
  }
}
