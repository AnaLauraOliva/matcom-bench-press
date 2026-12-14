import type { MuscleGroup } from '../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../domain/entities/TrainingProgram'

/** Contrato de acceso al catálogo de programas de entrenamiento. */
export interface ProgramRepository {
  /**
   * Devuelve los programas con los permisos del entrenador indicado.
   *
   * Sin `trainerId`, los permisos quedan en falso. Con él, se combinan los
   * programas del catálogo con `GET /trainers/:id/programs`.
   */
  getAll(trainerId?: number): Promise<TrainingProgramSummary[]>

  /** Grupos musculares que el ciclo del programa debe cubrir. */
  getMuscleGroups(programId: number): Promise<MuscleGroup[]>
}
