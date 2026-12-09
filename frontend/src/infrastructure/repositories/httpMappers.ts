import type { Exercise, ExerciseType, IntensityLevel, MuscleGroup } from '../../domain/entities/Exercise'
import type { RoutineBlockKind } from '../../domain/entities/GeneratedRoutine'
import type { TrainingProgramSummary } from '../../domain/entities/TrainingProgram'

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

/** Programa de entrenamiento del API de backend. */
export type ApiProgram = {
  programId: number
  name: string
  active: boolean
  objective: string
  description: string
  routineCount: number
  enrolledClientsCount: number
  permissions: {
    canGenerate: boolean
    canValidate: boolean
  }
}

/** Página de programas devuelta por GET /programs. */
export type ApiProgramPage = {
  programs: ApiProgram[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Bloque estructural del API de backend. */
export type ApiRoutineBlock = {
  kind: RoutineBlockKind
  title: string
  exercises: { idExercise: number; repetitions?: number; restSeconds?: number }[]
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

/** Convierte un programa del API a la entidad del dominio. */
export function mapProgram(program: ApiProgram): TrainingProgramSummary {
  return {
    id: program.programId,
    name: program.name,
    active: program.active,
    objective: program.objective,
    description: program.description,
    enrolledClientsCount: program.enrolledClientsCount,
    permissions: {
      canGenerate: program.permissions.canGenerate,
      canValidate: program.permissions.canValidate,
    },
  }
}

/**
 * Convierte un ejercicio del API a la entidad del dominio.
 *
 * El listado del backend solo devuelve `muscleGroupIds`, por lo que el catálogo
 * de grupos musculares se recibe aparte para resolver los nombres.
 */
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
