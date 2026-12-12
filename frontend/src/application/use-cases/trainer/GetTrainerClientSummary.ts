import type { TrainerClientSummary } from '../../../domain/entities/TrainerDashboard'
import type {
  AttendedProgram,
  TrainerClientSummaryRepository,
} from '../../ports/TrainerClientSummaryRepository'

/** Obtiene el resumen de clientes activos y en espera del entrenador. */
export class GetTrainerClientSummary {
  private readonly repository: TrainerClientSummaryRepository

  constructor(repository: TrainerClientSummaryRepository) {
    this.repository = repository
  }

  execute(
    trainerId: number,
    attendedPrograms: readonly AttendedProgram[],
  ): Promise<TrainerClientSummary> {
    return this.repository.getSummary(trainerId, attendedPrograms)
  }
}
