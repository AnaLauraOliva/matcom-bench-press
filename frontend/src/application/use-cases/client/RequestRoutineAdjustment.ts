import type {
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
} from '../../../domain/entities/ClientTraining'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Crea una solicitud virtual de ajuste de rutina dirigida a un entrenador. */
export class RequestRoutineAdjustment {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida la rutina, el entrenador y la longitud máxima del motivo (500). */
  execute(
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    if (!Number.isInteger(input.routineId) || input.routineId <= 0) {
      return Promise.reject(new Error('La rutina seleccionada no es válida.'))
    }
    if (!Number.isInteger(input.trainerId) || input.trainerId <= 0) {
      return Promise.reject(
        new Error('Debes seleccionar un entrenador para el ajuste.'),
      )
    }

    const trimmedReason = input.reason?.trim()
    if (trimmedReason && trimmedReason.length > 500) {
      return Promise.reject(
        new Error('El motivo no puede superar los 500 caracteres.'),
      )
    }

    return this.repository.requestRoutineAdjustment({
      routineId: input.routineId,
      trainerId: input.trainerId,
      reason: trimmedReason || undefined,
    })
  }
}