import type {
  GeneratedRoutinesReportPage,
  GeneratedRoutinesReportQuery,
} from '../../../domain/entities/GeneratedRoutinesReport'
import type { GeneratedRoutinesReportRepository } from '../../ports/GeneratedRoutinesReportRepository'

/** Obtiene una página del reporte de rutinas generadas de un programa. */
export class GetGeneratedRoutinesReport {
  private readonly repository: GeneratedRoutinesReportRepository

  constructor(repository: GeneratedRoutinesReportRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta con el programa, orden y paginación dados. */
  execute(query: GeneratedRoutinesReportQuery): Promise<GeneratedRoutinesReportPage> {
    return this.repository.getReport(query)
  }
}
