import type { Exercise, ExerciseType, IntensityLevel, MuscleGroup } from '../../../domain/entities/Exercise'
import type { RoutineAssignmentRequestType } from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentState } from '../../../domain/entities/ClientTraining'
import type {
  AdjustmentRequestState,
  RoutineAdjustmentRequest,
} from '../../../domain/entities/RoutineAdjustmentRequest'
import type {
  RoutineBlockType,
  RoutineIntensity,
  RoutineStructure,
  RoutineStructureBlock,
  RoutineSummary,
  RoutineValidationStatus,
} from '../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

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
  attends: boolean
  /** Permisos del actor sobre el programa (incluidos en detalle/create/update y, según endpoint, en listados). */
  permissions?: {
    canGenerate: boolean
    canValidate: boolean
  }
}

/** Programa de un entrenador con sus permisos, según GET /trainers/:id/programs. */
export type ApiTrainerProgram = {
  programId: number
  permissions: {
    canGenerate: boolean
    canValidate: boolean
  }
}

/** Respuesta de GET /trainers/:id/programs. */
export type ApiTrainerPrograms = {
  trainerId: number
  programs: ApiTrainerProgram[]
}

/** Grupo muscular del detalle de un programa (GET /programs/:id). */
export type ApiProgramMuscleGroup = {
  groupId: number
  name: string
}

/** Detalle de un programa devuelto por GET/POST/PATCH /programs/:id. */
export type ApiProgramDetail = ApiProgram & {
  muscleGroups: ApiProgramMuscleGroup[]
}

/** Página de programas devuelta por GET /programs. */
export type ApiProgramPage = {
  programs: ApiProgram[]
  page: number
  limit: number
  total: number
  totalPages: number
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

/** Convierte un grupo muscular del API al modelo de dominio. */
export function mapMuscleGroup(group: ApiMuscleGroup): MuscleGroup {
  return { id: group.id, name: group.name }
}

/** Rutina del listado del API de backend. */
export type ApiRoutineSummary = {
  id: number
  name: string
  date: string
  idCreator: number
  creatorName: string
  programNames: string[]
  assignedClientsCount: number
  creatorSpecialty?: string
  assignmentState?: RoutineAssignmentState
  active?: boolean
  force?: boolean
  validation: {
    status: RoutineValidationStatus
    observations?: string | null
  }
}

/** Página de rutinas devuelta por GET /routines. */
export type ApiRoutinePage = {
  routines: ApiRoutineSummary[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Página de clientes devuelta por GET /clients. */
export type ApiClientPage = {
  items: {
    clientId: number
    name: string
    location: { locationId: number; name: string }
    enrollment: {
      programId: number
      state: string
      registrationDate: string
    } | null
  }[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Rutina asignada a un cliente, con el estado de la asignación. */
export type ApiClientAssignedRoutine = ApiRoutineSummary & {
  assignmentState: string
}

/** Rutinas de un cliente devueltas por GET /clients/:id/routines. */
export type ApiClientRoutines = {
  clientId: number
  routines: ApiClientAssignedRoutine[]
}

/** Solicitud pendiente de asignación de rutina. */
export type ApiRoutineAssignmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  date: string
  type: RoutineAssignmentRequestType
}

/** Solicitudes devueltas por GET /request/routine_assignment. */
export type ApiRoutineAssignmentRequests = {
  requests: ApiRoutineAssignmentRequest[]
}

/** Solicitud de ajuste de rutina devuelta por GET /adjustment-requests. */
export type ApiAdjustmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  reason: string | null
  state: AdjustmentRequestState
  date: string
}

/** Página de solicitudes de ajuste devuelta por GET /adjustment-requests. */
export type ApiAdjustmentRequestPage = {
  items: ApiAdjustmentRequest[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Convierte una solicitud de ajuste del API a la entidad del dominio. */
export function mapAdjustmentRequest(
  request: ApiAdjustmentRequest,
): RoutineAdjustmentRequest {
  return {
    id: request.id,
    clientId: request.clientId,
    clientName: request.clientName,
    routineId: request.routineId,
    routineName: request.routineName,
    reason: request.reason,
    state: request.state,
    date: request.date,
  }
}

/** Ejercicio de un bloque estructural del API de backend. */
export type ApiStructureExercise = {
  exerciseId: number
  exerciseName: string | null
  order: number
  sets: number | null
  repetitions: number | null
  time: number | null
  intensity: RoutineIntensity
}

/** Bloque estructural del API de backend. */
export type ApiStructureBlock = {
  type: RoutineBlockType
  order: number
  duration: number | null
  repetitions: number | null
  rest: number | null
  exercises: ApiStructureExercise[]
  blocks: ApiStructureBlock[]
}

/** Detalle de rutina devuelto por GET /routines/:id. */
export type ApiRoutineDetail = ApiRoutineSummary & {
  blocks: ApiStructureBlock[] | null
  hasStructure: boolean
  structureVersion: number | null
}

/** Convierte una rutina del listado del API a la entidad del dominio. */
export function mapRoutine(routine: ApiRoutineSummary): RoutineSummary {
  return {
    id: routine.id,
    name: routine.name,
    date: routine.date,
    idCreator: routine.idCreator,
    creatorName: routine.creatorName,
    programNames: routine.programNames,
    assignedClientsCount: routine.assignedClientsCount,
    validationStatus: routine.validation.status,
    validationObservations: routine.validation.observations,
    ...(routine.force !== undefined ? { force: routine.force } : {}),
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

/** Convierte una lista de bloques del API a la estructura del dominio. */
export function mapStructureBlocks(blocks: ApiStructureBlock[]): RoutineStructureBlock[] {
  return blocks.map(mapStructureBlock)
}

/** Convierte el detalle de una rutina a su estructura de bloques. */
export function mapRoutineStructure(routine: ApiRoutineDetail): RoutineStructure {
  return {
    blocks: mapStructureBlocks(routine.blocks ?? []),
    hasStructure: routine.hasStructure,
  }
}

/** Convierte un programa del API a la entidad del dominio. */
export function mapProgram(
  program: ApiProgram,
  permissions?: ApiTrainerProgram['permissions'],
): TrainingProgramSummary {
  const perms = permissions ?? program.permissions

  return {
    id: program.programId,
    name: program.name,
    active: program.active,
    objective: program.objective,
    description: program.description,
    enrolledClientsCount: program.enrolledClientsCount,
    routineCount: program.routineCount,
    canGenerate: perms?.canGenerate ?? false,
    canValidate: perms?.canValidate ?? false,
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