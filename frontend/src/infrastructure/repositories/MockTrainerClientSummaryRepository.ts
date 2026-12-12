import type { TrainerClientSummaryRepository } from '../../application/ports/TrainerClientSummaryRepository'
import type { TrainerClientSummary } from '../../domain/entities/TrainerDashboard'

/** Resumen de clientes de demostración para desarrollar sin backend. */
export class MockTrainerClientSummaryRepository implements TrainerClientSummaryRepository {
  async getSummary(): Promise<TrainerClientSummary> {
    return { activeClientsInRoutines: 13, waitingClients: 4 }
  }
}
