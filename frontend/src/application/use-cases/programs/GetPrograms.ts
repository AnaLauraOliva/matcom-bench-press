import type { ProgramRepository } from '../../ports/ProgramRepository'

/** Obtiene todos los programas de entrenamiento disponibles. */
export class GetPrograms {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute() {
    return this.repository.getAll()
  }
}
