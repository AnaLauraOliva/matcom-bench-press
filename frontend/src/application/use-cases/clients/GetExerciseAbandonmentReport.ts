import type { ExerciseAbandonmentReport } from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Obtiene el top de ejercicios con mayor tasa de abandono del cliente (RF-28). */
export class GetExerciseAbandonmentReport {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta la consulta de abandono, opcionalmente filtrada por programa. */
  execute(programId?: number): Promise<ExerciseAbandonmentReport> {
    return this.repository.getExerciseAbandonmentReport(programId)
  }
}