import apiClient from '../../http/apiClient'
import type { GenerateRoutinePort } from '../../../application/ports/GenerateRoutinePort'
import type {
  GenerateRoutineRequest,
  GeneratedRoutine,
} from '../../../domain/entities/GeneratedRoutine'
import {
  intensityToApi,
  mapStructureBlocks,
  type ApiStructureBlock,
} from '../shared/httpMappers'

/** Rutina generada como la devuelve el API de backend. */
type ApiGeneratedRoutine = {
  id: number
  name: string
  programNames: string[]
  blocks: ApiStructureBlock[]
}

/**
 * Adaptador HTTP de la generación de rutinas.
 *
 * Contrato del backend: POST /routines recibe
 * { programIds, exercises: [{idExercise, intensity}], exerciseCount,
 *   muscleGroupIds, typeProportions: {FUERZA, CARDIO, FLEXIBILIDAD}, intensity,
 *   name } y devuelve { routine: { name, programNames, blocks } }, con los
 * bloques en la misma forma que guarda MongoDB.
 */
export class HttpGenerateRoutine implements GenerateRoutinePort {
  async generate(request: GenerateRoutineRequest): Promise<GeneratedRoutine> {
    const response = await apiClient.post<{ routine: ApiGeneratedRoutine }>('/routines', {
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
      programNames: routine.programNames,
      blocks: mapStructureBlocks(routine.blocks),
    }
  }
}
