import type { ClientProgressReport } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el reporte de progreso del cliente, general o filtrado por programa. */
export class GetClientProgressReport {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del reporte de desempeño y tasas de finalización. */
  execute(idUser: number, programId?: number): Promise<ClientProgressReport> {
    return this.repository.getProgressReport(idUser, programId)
  }
}