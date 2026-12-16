import type {
  ValidatedRoutinesReportPage,
  ValidatedRoutinesReportQuery,
} from '../../../domain/entities/ValidatedRoutinesReport'
import type { ValidatedRoutinesReportRepository } from '../../ports/ValidatedRoutinesReportRepository'

/** Obtiene una página del reporte de validaciones de un jefe de sala. */
export class GetValidatedRoutinesReport {
  private readonly repository: ValidatedRoutinesReportRepository

  constructor(repository: ValidatedRoutinesReportRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta con el jefe de sala, orden y paginación dados. */
  execute(
    query: ValidatedRoutinesReportQuery,
  ): Promise<ValidatedRoutinesReportPage> {
    return this.repository.getReport(query)
  }
}
