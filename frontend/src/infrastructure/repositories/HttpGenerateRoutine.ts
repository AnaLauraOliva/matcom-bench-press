import apiClient from '../http/apiClient'
import type { GenerateRoutinePort } from '../../application/ports/GenerateRoutinePort'
import type {
  GenerateRoutineRequest,
  GeneratedRoutine,
} from '../../domain/entities/GeneratedRoutine'
import {
  intensityToApi,
  mapStructureBlocks,
  type ApiRoutineDetail,
} from './httpMappers'

/**
 * Adaptador HTTP para la generación automática de rutinas (`POST /api/routines`).
 */
export class HttpGenerateRoutine implements GenerateRoutinePort {
  async generate(request: GenerateRoutineRequest): Promise<GeneratedRoutine> {
    const response = await apiClient.post<{ routine: ApiRoutineDetail }>('/routines', {
      programIds: request.programs.map((program) => program.id),
      exercises: request.exercises.map((exercise) => ({
        idExercise: exercise.id,
        intensity: intensityToApi[exercise.intensity],
      })),
      exerciseCount: request.exerciseCount,
      muscleGroupIds: request.muscleGroupIds,
      typeProportions: {
        FUERZA: request.typeProportions.Fuerza,
        CARDIO: request.typeProportions.Cardio,
        FLEXIBILIDAD: request.typeProportions.Flexibilidad,
      },
      intensity: intensityToApi[request.intensity],
      name: request.name,
    })

    const { routine } = response.data

    return {
      id: routine.id,
      name: routine.name,
      program: routine.programNames.join(', '),
      exercises: request.exercises,
      blocks: mapStructureBlocks(routine.blocks ?? []),
    }
  }
}
