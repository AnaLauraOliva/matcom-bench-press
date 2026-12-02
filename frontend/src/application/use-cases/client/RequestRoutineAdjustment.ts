import type {
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
} from '../../../domain/entities/ClientTraining'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Envía una solicitud virtual de ajuste de rutina a un entrenador específico. */
export class RequestRoutineAdjustment {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida el entrenador destino y el motivo antes de registrar la solicitud. */
  execute(
    idUser: number,
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    const reason = input.reason.trim()

    if (!input.trainerId) {
      throw new Error('Debes seleccionar un entrenador para atender el ajuste.')
    }
    if (reason.length < 10) {
      throw new Error('Describe el motivo del ajuste con al menos 10 caracteres.')
    }

    return this.repository.requestRoutineAdjustment(idUser, {
      ...input,
      reason,
    })
  }
}