import type { DuplicateExerciseGroup } from '../../../domain/entities/DuplicateExercise'
import { findDuplicateExerciseGroups } from '../../../domain/entities/DuplicateExercise'
import type { ExerciseRepository } from '../../ports/ExerciseRepository'

/** Localiza ejercicios duplicados en el banco real del backend. */
export class GetDuplicateExercises {
  private readonly repository: ExerciseRepository

  constructor(repository: ExerciseRepository) {
    this.repository = repository
  }

  async execute(): Promise<DuplicateExerciseGroup[]> {
    const exercises = await this.repository.getAll()
    return findDuplicateExerciseGroups(exercises)
  }
}
