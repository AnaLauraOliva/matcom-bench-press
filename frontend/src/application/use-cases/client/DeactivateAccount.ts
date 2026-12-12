import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Desactiva de forma lógica la cuenta del cliente indicado. */
export class DeactivateAccount {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Ejecuta la desactivación lógica de la cuenta. */
  execute(idUser: number): Promise<void> {
    return this.repository.deactivateAccount(idUser)
  }
}