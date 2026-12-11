import type { TrainingProgramSummary } from '../../domain/entities/TrainingProgram'

/** Contrato de acceso al catálogo de programas de entrenamiento. */
export interface ProgramRepository {
  getAll(): Promise<TrainingProgramSummary[]>
}
