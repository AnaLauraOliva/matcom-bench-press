import type { ExerciseRepository } from '../../ports/ExerciseRepository'

/** Elimina un ejercicio del banco. El backend impide borrar los usados en rutinas. */
export class DeleteExercise {
  private readonly repository: ExerciseRepository

  constructor(repository: ExerciseRepository) {
    this.repository = repository
  }

  execute(exerciseId: number): Promise<void> {
    if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
      return Promise.reject(new Error('Identificador de ejercicio no válido.'))
    }
    return this.repository.delete(exerciseId)
  }
}
