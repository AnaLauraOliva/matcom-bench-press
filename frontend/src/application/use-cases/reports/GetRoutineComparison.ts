import type { RoutineComparison } from '../../../domain/entities/RoutineComparison'
import type { RoutineComparisonRepository } from '../../ports/RoutineComparisonRepository'

/** Obtiene la comparación estructural y de balance de varias rutinas. */
export class GetRoutineComparison {
  private readonly repository: RoutineComparisonRepository

  constructor(repository: RoutineComparisonRepository) {
    this.repository = repository
  }

  /** Compara las rutinas indicadas (entre 2 y 5 ids). */
  execute(routineIds: readonly number[]): Promise<RoutineComparison> {
    return this.repository.compare(routineIds)
  }
}
