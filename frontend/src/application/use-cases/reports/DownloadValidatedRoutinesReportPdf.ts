import type {
  ValidatedRoutinesReportPdf,
  ValidatedRoutinesReportPdfQuery,
} from '../../../domain/entities/ValidatedRoutinesReport'
import type { ValidatedRoutinesReportRepository } from '../../ports/ValidatedRoutinesReportRepository'

/** Límite máximo de validaciones por consulta PDF aceptado por el backend. */
const PDF_PAGE_SIZE = 100

/** Descarga el PDF del reporte de validaciones de un jefe de sala. */
export class DownloadValidatedRoutinesReportPdf {
  private readonly repository: ValidatedRoutinesReportRepository

  constructor(repository: ValidatedRoutinesReportRepository) {
    this.repository = repository
  }

  /**
   * Pide el PDF con la página máxima permitida para incluir todas las
   * validaciones que el backend pueda entregar en una sola consulta.
   */
  execute(
    query: ValidatedRoutinesReportPdfQuery,
  ): Promise<ValidatedRoutinesReportPdf> {
    return this.repository.exportPdf({
      ...query,
      page: 1,
      limit: PDF_PAGE_SIZE,
    })
  }
}
