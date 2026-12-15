import type { TrainerProfileCommandRepository } from '../../ports/TrainerProfileRepository'

/** Desactiva de forma lógica la cuenta del entrenador indicado. */
export class DeactivateTrainerAccount {
  private readonly repository: TrainerProfileCommandRepository

  constructor(repository: TrainerProfileCommandRepository) {
    this.repository = repository
  }

  /** Ejecuta la desactivación lógica de la cuenta. */
  execute(idUser: number): Promise<void> {
    return this.repository.deactivateAccount(idUser)
  }
}
