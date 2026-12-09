import type { RoutineRepository } from '../../ports/RoutineRepository'

/** Obtiene las rutinas visibles para el usuario autenticado. */
export class GetRoutines {
  private readonly repository: RoutineRepository

  constructor(repository: RoutineRepository) {
    this.repository = repository
  }

  execute() {
    return this.repository.getAll()
  }
}
