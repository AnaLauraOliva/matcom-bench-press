import apiClient from '../../http/apiClient'
import { getApiErrorMessage } from '../../../shared/http/apiErrorMessage'
import type { ExerciseRepository } from '../../../application/ports/ExerciseRepository'
import type {
  CreateExerciseInput,
  Exercise,
  MuscleGroup,
} from '../../../domain/entities/Exercise'
import {
  intensityToApi,
  mapExercise,
  mapMuscleGroup,
  type ApiExercise,
  type ApiExercisePage,
  type ApiMuscleGroup,
  typeToApi
} from '../shared/httpMappers'

/** Tamaño máximo de página aceptado por GET /exercises. */
const EXERCISES_PAGE_SIZE = 100

/**
 * Adaptador HTTP del banco de ejercicios.
 *
 * Contrato del backend:
 * - GET /exercises devuelve { items, page, limit, total, totalPages }.
 * - GET /muscle-groups devuelve { muscleGroups: [{ id, name }] }.
 * - POST /exercises recibe { name, description, intensity, types, muscleGroupIds }
 *   y devuelve { exercise }.
 */
export class HttpExerciseRepository implements ExerciseRepository {
  // El catálogo se comparte entre getAll y getMuscleGroups para no pedirlo dos veces.
  private muscleGroupsRequest: Promise<MuscleGroup[]> | null = null

  async getAll(): Promise<Exercise[]> {
    const [groups, firstPage] = await Promise.all([
      this.loadMuscleGroups(),
      this.fetchExercisePage(1),
    ])

    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.totalPages - 1) },
        (_, index) => this.fetchExercisePage(index + 2),
      ),
    )

    return [firstPage, ...remainingPages]
      .flatMap((page) => page.items)
      .map((exercise) => mapExercise(exercise, groups))
  }

  async getMuscleGroups(): Promise<MuscleGroup[]> {
    return this.loadMuscleGroups()
  }

  async create(input: CreateExerciseInput): Promise<Exercise> {
    const [groups, response] = await Promise.all([
      this.loadMuscleGroups(),
      apiClient.post<{ exercise: ApiExercise }>('/exercises', {
        name: input.name.trim(),
        description: input.description.trim(),
        intensity: intensityToApi[input.intensity],
        types: input.types.map((type) => typeToApi[type]),
        muscleGroupIds: input.muscleGroupIds,
      }),
    ])

    return mapExercise(response.data.exercise, groups)
  }

  async delete(exerciseId: number): Promise<void> {
    try {
      await apiClient.delete(`/exercises/${exerciseId}`)
    } catch (error) {
      throw new Error(
        getApiErrorMessage(error, 'No se pudo eliminar el ejercicio.'),
        { cause: error },
      )
    }
  }

  private fetchExercisePage(page: number): Promise<ApiExercisePage> {
    return apiClient
      .get<ApiExercisePage>('/exercises', {
        params: { page, limit: EXERCISES_PAGE_SIZE },
      })
      .then((response) => response.data)
  }

  private loadMuscleGroups(): Promise<MuscleGroup[]> {
    if (!this.muscleGroupsRequest) {
      this.muscleGroupsRequest = apiClient
        .get<{ muscleGroups: ApiMuscleGroup[] }>('/muscle-groups')
        .then((response) => response.data.muscleGroups.map(mapMuscleGroup))
        .catch((error: unknown) => {
          // Permite reintentar la carga si la petición falla.
          this.muscleGroupsRequest = null
          throw error
        })
    }

    return this.muscleGroupsRequest
  }
}
