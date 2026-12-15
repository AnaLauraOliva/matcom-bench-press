import type { SessionProgressRow } from '../../domain/entities/ClientTraining'

/** Columnas ordenables en la tabla de resultados de progreso. */
export type ProgressSortColumn =
  | 'executedAt'
  | 'routineName'
  | 'programName'
  | 'durationMinutes'
  | 'completedCount'
  | 'completionRate'

/** Dirección de ordenamiento de la tabla. */
export type SortDirection = 'asc' | 'desc'

/**
 * Estrategias de comparación por columna (patrón Strategy + OCP).
 * Permite ordenar cada columna según las necesidades del usuario sin
 * condicionales repetitivos.
 */
const PROGRESS_SORT_STRATEGIES: Record<
  ProgressSortColumn,
  (a: SessionProgressRow, b: SessionProgressRow) => number
> = {
  executedAt: (a, b) => a.executedAt.localeCompare(b.executedAt),
  routineName: (a, b) => a.routineName.localeCompare(b.routineName),
  programName: (a, b) => a.programName.localeCompare(b.programName),
  durationMinutes: (a, b) => a.durationMinutes - b.durationMinutes,
  completedCount: (a, b) => a.completedCount - b.completedCount,
  completionRate: (a, b) => a.completionRate - b.completionRate,
}

/** Ordena una copia inmutable de las filas del reporte según columna y dirección. */
export function sortProgressRows(
  rows: SessionProgressRow[],
  column: ProgressSortColumn,
  direction: SortDirection,
): SessionProgressRow[] {
  const comparator = PROGRESS_SORT_STRATEGIES[column]
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => comparator(a, b) * factor)
}
