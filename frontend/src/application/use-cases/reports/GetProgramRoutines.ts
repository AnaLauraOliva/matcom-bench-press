import type { ComparisonProgramRoutine } from '../../../domain/entities/RoutineComparison'
import type { RoutineComparisonRepository } from '../../ports/RoutineComparisonRepository'

/** Obtiene las rutinas activas de un programa para los selectores de comparación. */
export class GetProgramRoutines {
  private readonly repository: RoutineComparisonRepository

  constructor(repository: RoutineComparisonRepository) {
    this.repository = repository
  }

  /** Lista las rutinas activas del programa indicado. */
  execute(programId: number): Promise<ComparisonProgramRoutine[]> {
    return this.repository.getProgramRoutines(programId)
  }
}
