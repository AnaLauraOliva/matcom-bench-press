import apiClient from '../http/apiClient'
import type { ExerciseRepository } from '../../application/ports/ExerciseRepository'
import type {
  CreateExerciseInput,
  Exercise,
  MuscleGroup,
} from '../../domain/entities/Exercise'
import {
  intensityToApi,
  mapExercise,
  mapMuscleGroup,
  type ApiExercise,
  type ApiExercisePage,
  type ApiMuscleGroup,
  typeToApi,
} from './httpMappers'

/**
 * Adaptador HTTP del banco de ejercicios contra el backend de develop.
 */
export class HttpExerciseRepository implements ExerciseRepository {
  async getAll(): Promise<Exercise[]> {
    const [exercisesResponse, groups] = await Promise.all([
      apiClient.get<ApiExercisePage>('/exercises', { params: { limit: 100 } }),
      this.getMuscleGroups(),
    ])
    return exercisesResponse.data.items.map((exercise) => mapExercise(exercise, groups))
  }

  async getMuscleGroups(): Promise<MuscleGroup[]> {
    const response = await apiClient.get<{ muscleGroups: ApiMuscleGroup[] }>('/muscle-groups')
    return response.data.muscleGroups.map(mapMuscleGroup)
  }

  async create(input: CreateExerciseInput): Promise<Exercise> {
    const [response, groups] = await Promise.all([
      apiClient.post<{ exercise: ApiExercise }>('/exercises', {
        name: input.name.trim(),
        description: input.description,
        types: input.types.map((type) => typeToApi[type]),
        intensity: intensityToApi[input.intensity],
        muscleGroupIds: input.muscleGroupIds,
      }),
      this.getMuscleGroups(),
    ])

    return mapExercise(response.data.exercise, groups)
  }
}
