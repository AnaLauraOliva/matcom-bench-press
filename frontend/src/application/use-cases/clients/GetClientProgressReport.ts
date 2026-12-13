import type { ClientProgressReport } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el reporte de progreso del cliente, general o filtrado por programa/rutina. */
export class GetClientProgressReport {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del reporte filtrado opcionalmente por programa y/o rutina. */
  execute(
    idUser: number,
    programId?: number,
    routineId?: number,
  ): Promise<ClientProgressReport> {
    return this.repository.getProgressReport(idUser, programId, routineId)
  }
}