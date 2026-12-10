import type { Exercise, ExerciseType, IntensityLevel, MuscleGroup } from '../../domain/entities/Exercise'
import type {
  RoutineBlockType,
  RoutineStructureBlock,
} from '../../domain/entities/Routine'

/** Grupo muscular del API de backend. */
export type ApiMuscleGroup = {
  id: number
  name: string
}

/** Tipo del ejercicio en el API de backend. */
export type ApiExerciseType = 'FUERZA' | 'CARDIO' | 'FLEXIBILIDAD'

/** Intensidad del ejercicio en el API de backend. */
export type ApiIntensityLevel = 'BAJA' | 'MEDIA' | 'ALTA'

/** Ejercicio del banco del API de backend. */
export type ApiExercise = {
  id: number
  name: string
  description: string
  intensity: ApiIntensityLevel
  types: ApiExerciseType[]
  muscleGroupIds: number[]
  date: string
  creatorId: number
}

/** Página de ejercicios devuelta por GET /exercises. */
export type ApiExercisePage = {
  items: ApiExercise[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Ejercicio dentro de un bloque estructural del API. */
export type ApiStructureExercise = {
  exerciseId: number
  exerciseName: string | null
  order: number
  sets: number | null
  repetitions: number | null
  time: number | null
  intensity: IntensityLevel
}

/** Bloque estructural del API (coincide con GET /routines/:id?blocks=true y POST /routines). */
export type ApiStructureBlock = {
  type: RoutineBlockType
  order: number
  duration: number | null
  repetitions: number | null
  rest: number | null
  exercises: ApiStructureExercise[]
  blocks: ApiStructureBlock[]
}

/** Detalle de rutina devuelto por POST /routines y GET /routines/:id?blocks=true. */
export type ApiRoutineDetail = {
  id: number
  name: string
  date: string
  idCreator: number
  creatorName: string
  programNames: string[]
  assignedClientsCount: number
  blocks: ApiStructureBlock[] | null
  hasStructure: boolean
  structureVersion: number | null
}

/** Mapeo inverso del tipo de ejercicio. */
export const typeToApi: Record<ExerciseType, ApiExerciseType> = {
  Fuerza: 'FUERZA',
  Cardio: 'CARDIO',
  Flexibilidad: 'FLEXIBILIDAD',
}

const typeFromApi: Record<ApiExerciseType, ExerciseType> = {
  FUERZA: 'Fuerza',
  CARDIO: 'Cardio',
  FLEXIBILIDAD: 'Flexibilidad',
}

/** Mapeo del nivel de intensidad a la forma del API de backend. */
export const intensityToApi: Record<IntensityLevel, ApiIntensityLevel> = {
  Bajo: 'BAJA',
  Medio: 'MEDIA',
  Alto: 'ALTA',
}

const intensityFromApi: Record<ApiIntensityLevel, IntensityLevel> = {
  BAJA: 'Bajo',
  MEDIA: 'Medio',
  ALTA: 'Alto',
}

export function mapMuscleGroup(group: ApiMuscleGroup): MuscleGroup {
  return { id: group.id, name: group.name }
}

/** Convierte un ejercicio del API a la entidad del dominio. */
export function mapExercise(exercise: ApiExercise, groups: MuscleGroup[] = []): Exercise {
  const groupsById = new Map(groups.map((group) => [group.id, group]))

  return {
    id: exercise.id,
    name: exercise.name,
    description: exercise.description,
    types: exercise.types.map((type) => typeFromApi[type]),
    intensity: intensityFromApi[exercise.intensity],
    muscleGroups: exercise.muscleGroupIds.flatMap((id) => {
      const group = groupsById.get(id)
      return group ? [group] : []
    }),
  }
}

function mapStructureBlock(block: ApiStructureBlock): RoutineStructureBlock {
  return {
    type: block.type,
    order: block.order,
    duration: block.duration,
    repetitions: block.repetitions,
    rest: block.rest,
    exercises: block.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.exerciseName,
      order: exercise.order,
      sets: exercise.sets,
      repetitions: exercise.repetitions,
      time: exercise.time,
      intensity: exercise.intensity,
    })),
    blocks: block.blocks.map(mapStructureBlock),
  }
}

/** Convierte una lista de bloques estructurales del API al dominio. */
export function mapStructureBlocks(blocks: ApiStructureBlock[]): RoutineStructureBlock[] {
  return blocks.map(mapStructureBlock)
}
