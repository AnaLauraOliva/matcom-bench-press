import type {
  ValidatedRoutinesReportPage,
  ValidatedRoutinesReportPdf,
  ValidatedRoutinesReportQuery,
} from '../../domain/entities/ValidatedRoutinesReport'

/** Contrato de acceso al reporte de rutinas validadas por un jefe de sala. */
export interface ValidatedRoutinesReportRepository {
  /** Obtiene una página de las validaciones del jefe de sala indicado. */
  getReport(query: ValidatedRoutinesReportQuery): Promise<ValidatedRoutinesReportPage>

  /** Exporta a PDF el reporte del jefe de sala con el orden y la página indicados. */
  exportPdf(query: ValidatedRoutinesReportQuery): Promise<ValidatedRoutinesReportPdf>
}
