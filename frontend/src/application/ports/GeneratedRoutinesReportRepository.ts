import type {
  GeneratedRoutinesReportPage,
  GeneratedRoutinesReportPdf,
  GeneratedRoutinesReportQuery,
} from '../../domain/entities/GeneratedRoutinesReport'

/** Contrato de acceso al reporte de rutinas generadas automáticamente. */
export interface GeneratedRoutinesReportRepository {
  /** Obtiene una página del reporte del programa indicado. */
  getReport(query: GeneratedRoutinesReportQuery): Promise<GeneratedRoutinesReportPage>

  /** Exporta a PDF el reporte del programa con el orden y la página indicados. */
  exportPdf(query: GeneratedRoutinesReportQuery): Promise<GeneratedRoutinesReportPdf>
}
