import type { ClientRoutine } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene las rutinas asignadas al cliente autenticado con sus bloques. */
export class GetClientRoutines {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de rutinas asignadas. */
  execute(): Promise<ClientRoutine[]> {
    return this.repository.getRoutines()
  }
}