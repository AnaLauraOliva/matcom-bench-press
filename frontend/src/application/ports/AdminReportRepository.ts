import type {
  AdjustmentPerformanceReport,
  AdminProgressReport,
  ExerciseAbandonmentReport,
  GeneratedRoutinesReport,
  IntensityPerformanceReport,
  ReportFilters,
  ReportValidator,
  RoutineComparisonReport,
  RoutinePerformanceReport,
  TopExercisesReport,
  ValidationsReport,
} from '../../domain/entities/AdminReports'

export type { ReportFilters } from '../../domain/entities/AdminReports'

/** Parámetros necesarios para descargar en PDF cualquiera de los 9 reportes. */
export type AdminReportPdfRequest =
  | {
      tab: 'progress'
      filters?: ReportFilters & {
        clientId?: number
        programId?: number
        routineId?: number
      }
    }
  | { tab: 'generated'; programId: number; filters?: ReportFilters }
  | { tab: 'popular'; programId: number }
  | {
      tab: 'validations'
      validatorId: number
      filters?: ReportFilters & { state?: 'Aprobada' | 'Rechazada' }
    }
  | {
      tab: 'performance'
      filters?: ReportFilters & { routineId?: number }
    }
  | { tab: 'comparison'; ids: readonly number[] }
  | {
      tab: 'intensity'
      filters?: ReportFilters & { programId?: number }
    }
  | {
      tab: 'abandonment'
      filters?: ReportFilters & { programId?: number }
    }
  | {
      tab: 'adjustments'
      filters?: ReportFilters & { programId?: number }
    }

/**
 * Consultas de los reportes globales disponibles para el administrador.
 *
 * Los filtros son opcionales; el adaptador HTTP solo envía los que llegan con
 * valor para no invalidar los esquemas del backend.
 */
export interface AdminReportRepository {
  /** Jefes de sala que pueden aparecer en el reporte de validaciones. */
  getValidators(): Promise<ReportValidator[]>

  /** Clientes activos/registrados para filtrar el reporte general de progreso. */
  getClients(): Promise<ReportValidator[]>

  /** Reporte general o individual de progreso de clientes (`GET /api/report/progress`). */
  getProgressReport(
    filters?: ReportFilters & {
      clientId?: number
      programId?: number
      routineId?: number
    },
  ): Promise<AdminProgressReport>

  /** RF-22: rutinas generadas automáticamente para un programa. */
  getGeneratedRoutines(
    programId: number,
    filters?: ReportFilters,
  ): Promise<GeneratedRoutinesReport>

  /** RF-23: ejercicios más utilizados en las rutinas finales de un programa. */
  getTopExercises(programId: number): Promise<TopExercisesReport>

  /** RF-24: validaciones realizadas por un revisor. */
  getValidations(
    validatorId: number,
    filters?: ReportFilters & { state?: 'Aprobada' | 'Rechazada' },
  ): Promise<ValidationsReport>

  /** RF-25: desempeño de clientes en las rutinas ejecutadas. */
  getRoutinePerformance(
    filters?: ReportFilters & { routineId?: number },
  ): Promise<RoutinePerformanceReport>

  /** RF-26: comparación de entre 2 y 5 rutinas. */
  getRoutineComparison(ids: readonly number[]): Promise<RoutineComparisonReport>

  /** RF-27: correlación entre intensidad y desempeño. */
  getIntensityPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<IntensityPerformanceReport>

  /** RF-28: ejercicios con mayor tasa de abandono. */
  getExerciseAbandonment(
    filters?: ReportFilters & { programId?: number },
  ): Promise<ExerciseAbandonmentReport>

  /** RF-29: clientes con ajustes frente al promedio de su sede. */
  getAdjustmentPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<AdjustmentPerformanceReport>

  /** Descarga el reporte directamente en PDF desde el backend (`?format=pdf`). */
  downloadReportPdf?(
    request: AdminReportPdfRequest,
    fallbackFileName: string,
  ): Promise<void>
}