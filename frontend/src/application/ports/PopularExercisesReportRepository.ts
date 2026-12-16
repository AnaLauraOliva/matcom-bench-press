import type {
  PopularExercisesReport,
  PopularExercisesReportPdf,
  PopularExercisesReportQuery,
} from '../../domain/entities/PopularExercisesReport'

/** Contrato de acceso al reporte de ejercicios populares de un programa. */
export interface PopularExercisesReportRepository {
  /** Obtiene el ranking y los datos agregados del programa indicado. */
  getReport(query: PopularExercisesReportQuery): Promise<PopularExercisesReport>

  /** Exporta a PDF el reporte del programa con el orden indicado. */
  exportPdf(query: PopularExercisesReportQuery): Promise<PopularExercisesReportPdf>
}
