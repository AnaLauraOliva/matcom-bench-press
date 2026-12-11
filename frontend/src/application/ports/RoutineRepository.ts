import type { RoutineStructure, RoutineSummary } from '../../domain/entities/Routine'

/** Contrato de acceso a las rutinas visibles y a su estructura de bloques. */
export interface RoutineRepository {
  getAll(): Promise<RoutineSummary[]>
  getStructure(routineId: number): Promise<RoutineStructure>
}
