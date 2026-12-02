import type {
  RoutineAdjustmentRequest,
  TrainerOption,
} from '../../../domain/entities/ClientTraining'
import type { ClientQueryRepository } from '../../ports/ClientRepository'

/** Resultado combinado con las solicitudes previas y los entrenadores disponibles. */
export type RoutineAdjustmentContext = {
  requests: RoutineAdjustmentRequest[]
  trainers: TrainerOption[]
}

/** Obtiene el historial de solicitudes de ajuste y los entrenadores elegibles. */
export class GetRoutineAdjustments {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  /** Ejecuta ambas lecturas en paralelo para inicializar la vista de ajustes. */
  async execute(idUser: number): Promise<RoutineAdjustmentContext> {
    const [requests, trainers] = await Promise.all([
      this.repository.getAdjustmentRequests(idUser),
      this.repository.getAvailableTrainers(),
    ])

    return { requests, trainers }
  }
}