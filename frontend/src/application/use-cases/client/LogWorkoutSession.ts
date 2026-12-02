import type {
  LogWorkoutSessionInput,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { ClientCommandRepository } from '../../ports/ClientRepository'

/** Registra una sesión de entrenamiento ejecutada a partir de una rutina asignada. */
export class LogWorkoutSession {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  /** Valida que la sesión tenga duración válida y al menos un ejercicio registrado. */
  execute(idUser: number, input: LogWorkoutSessionInput): Promise<WorkoutSession> {
    if (input.durationMinutes <= 0) {
      throw new Error('La duración de la sesión debe ser mayor que 0 minutos.')
    }
    if (input.exerciseResults.length === 0) {
      throw new Error('La sesión debe incluir el resultado de al menos un ejercicio.')
    }

    return this.repository.logSession(idUser, {
      ...input,
      overallNotes: input.overallNotes?.trim() || undefined,
    })
  }
}