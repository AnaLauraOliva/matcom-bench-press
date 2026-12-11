import type { RoutineRepository } from '../../ports/RoutineRepository'

/** Obtiene la estructura de bloques de una rutina. */
export class GetRoutineStructure {
  private readonly repository: RoutineRepository

  constructor(repository: RoutineRepository) {
    this.repository = repository
  }

  execute(routineId: number) {
    return this.repository.getStructure(routineId)
  }
}
