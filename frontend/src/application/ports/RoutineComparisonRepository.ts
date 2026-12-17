import type {
  ComparisonProgramRoutine,
  RoutineComparison,
  RoutineComparisonPdf,
} from '../../domain/entities/RoutineComparison'

/** Contrato de acceso a la comparación de rutinas y a sus programas. */
export interface RoutineComparisonRepository {
  /** Compara entre 2 y 5 rutinas. */
  compare(routineIds: readonly number[]): Promise<RoutineComparison>

  /** Exporta a PDF la comparación de las rutinas indicadas. */
  exportPdf(routineIds: readonly number[]): Promise<RoutineComparisonPdf>

  /** Rutinas activas (no eliminadas) de un programa. */
  getProgramRoutines(programId: number): Promise<ComparisonProgramRoutine[]>
}
