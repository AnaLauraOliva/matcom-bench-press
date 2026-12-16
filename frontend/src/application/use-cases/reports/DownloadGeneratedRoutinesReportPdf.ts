import type {
  GeneratedRoutinesReportPdf,
  GeneratedRoutinesReportPdfQuery,
} from '../../../domain/entities/GeneratedRoutinesReport'
import type { GeneratedRoutinesReportRepository } from '../../ports/GeneratedRoutinesReportRepository'

/** Límite máximo de rutinas por consulta PDF aceptado por el backend. */
const PDF_PAGE_SIZE = 100

/** Descarga el PDF del reporte de rutinas generadas. */
export class DownloadGeneratedRoutinesReportPdf {
  private readonly repository: GeneratedRoutinesReportRepository

  constructor(repository: GeneratedRoutinesReportRepository) {
    this.repository = repository
  }

  /**
   * Pide el PDF con la página máxima permitida para incluir todas las rutinas
   * que el backend pueda entregar en una sola consulta.
   */
  execute(query: GeneratedRoutinesReportPdfQuery): Promise<GeneratedRoutinesReportPdf> {
    return this.repository.exportPdf({
      ...query,
      page: 1,
      limit: PDF_PAGE_SIZE,
    })
  }
}
