import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Desactiva de forma lógica la cuenta del cliente. */
export class DeactivateAccount {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Ejecuta la desactivación lógica para el usuario indicado. */
  execute(idUser: number): Promise<void> {
    return this.repository.deactivateAccount(idUser)
  }
}