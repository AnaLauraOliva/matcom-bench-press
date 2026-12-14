import type {
  LogWorkoutSessionInput,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Registra una sesión de entrenamiento ejecutada para una rutina asignada. */
export class LogWorkoutSession {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida la duración positiva y la presencia de ejercicios registrados. */
  execute(
    idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    if (!Number.isInteger(input.durationMinutes) || input.durationMinutes <= 0) {
      return Promise.reject(
        new Error('La duración de la sesión debe ser mayor a 0 minutos.'),
      )
    }
    if (input.exerciseResults.length === 0) {
      return Promise.reject(
        new Error('La sesión debe incluir al menos un ejercicio registrado.'),
      )
    }

    return this.repository.logSession(idUser, {
      ...input,
      overallNotes: input.overallNotes?.trim() || undefined,
    })
  }
}