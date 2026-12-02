import type { ClientRoutine } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene las rutinas asignadas al cliente con su estructura de bloques. */
export class GetClientRoutines {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de rutinas del cliente. */
  execute(idUser: number): Promise<ClientRoutine[]> {
    return this.repository.getRoutines(idUser)
  }
}