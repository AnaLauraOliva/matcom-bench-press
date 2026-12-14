import type { ClientProgressReport } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el reporte de progreso del cliente, filtrado por programa, rutina y fechas. */
export class GetClientProgressReport {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta del reporte con filtros opcionales. */
  execute(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ClientProgressReport> {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      return Promise.reject(
        new Error('La fecha inicial no puede ser posterior a la fecha final.'),
      )
    }
    return this.repository.getProgressReport(
      idUser,
      programId,
      routineId,
      dateFrom,
      dateTo,
    )
  }
}