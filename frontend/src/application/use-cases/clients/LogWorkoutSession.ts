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

  /** Valida duración (1-1439 min), fecha no futura y ejercicios registrados. */
  execute(
    idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    if (
      !Number.isInteger(input.durationMinutes) ||
      input.durationMinutes <= 0 ||
      input.durationMinutes >= 1440
    ) {
      return Promise.reject(
        new Error('La duración debe estar entre 1 y 1439 minutos.'),
      )
    }
    if (input.exerciseResults.length === 0) {
      return Promise.reject(
        new Error('La sesión debe incluir al menos un ejercicio registrado.'),
      )
    }
    if (input.date) {
      const today = new Date().toISOString().slice(0, 10)
      if (input.date > today) {
        return Promise.reject(
          new Error('La fecha de ejecución no puede ser futura.'),
        )
      }
    }

    return this.repository.logSession(idUser, {
      ...input,
      overallNotes: input.overallNotes?.trim() || undefined,
      exerciseResults: input.exerciseResults.map((item) => ({
        ...item,
        notes: item.notes?.trim() || undefined,
      })),
    })
  }
}