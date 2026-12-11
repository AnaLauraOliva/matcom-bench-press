import type { ProgramRepository } from '../../ports/ProgramRepository'

/** Obtiene todos los programas de entrenamiento con los permisos del entrenador. */
export class GetPrograms {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(trainerId?: number) {
    return this.repository.getAll(trainerId)
  }
}
