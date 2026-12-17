import type { DuplicateExerciseGroup } from '../../../domain/entities/DuplicateExercise'
import { findExerciseBankGroups } from '../../../domain/entities/DuplicateExercise'
import type { ExerciseRepository } from '../../ports/ExerciseRepository'

/** Carga el banco de ejercicios agrupando duplicados y ejercicios únicos. */
export class GetDuplicateExercises {
  private readonly repository: ExerciseRepository

  constructor(repository: ExerciseRepository) {
    this.repository = repository
  }

  async execute(): Promise<DuplicateExerciseGroup[]> {
    const exercises = await this.repository.getAll()
    return findExerciseBankGroups(exercises)
  }
}
