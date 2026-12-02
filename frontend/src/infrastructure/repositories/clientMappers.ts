import type { ClientGender, ClientProfile, ClientProgram } from '../../domain/entities/ClientProfile'
import type {
  AdjustmentRequestStatus,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineBlock,
  ClientRoutineStatus,
  IntensityProgressMetric,
  RoutineAdjustmentRequest,
  SessionProgressRow,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../domain/entities/Exercise'
import type { RoutineBlockKind } from '../../domain/entities/GeneratedRoutine'
import type { Location } from '../../domain/entities/Location'
import {
  mapExercise,
  type ApiExercise,
  type ApiIntensityLevel,
} from './httpMappers'

/** Mapeo de intensidades del API hacia la entidad de dominio. */
const intensityFromApi: Record<ApiIntensityLevel, IntensityLevel> = {
  BAJA: 'Bajo',
  MEDIA: 'Medio',
  ALTA: 'Alto',
}

/** Programa del cliente según el contrato del API. */
export type ApiClientProgram = {
  idProgram: number
  name: string
  objective: string
  enrolledAt: string
  active: boolean
}

/** Perfil del cliente según el contrato del API. */
export type ApiClientProfile = {
  idUser: number
  name: string
  email: string
  phone: string
  age: number
  gender: ClientGender
  location: Location
  active: boolean
  registerDate: string
  enrolledPrograms: ApiClientProgram[]
}

/** Bloque recursivo de rutina según el contrato del API. */
export type ApiClientRoutineBlock = {
  id: string
  kind: RoutineBlockKind
  title: string
  rounds?: number
  restSeconds?: number
  notes?: string
  exercises: {
    idExercise: number
    sets?: number
    repetitions?: number
    durationSeconds?: number
    restSeconds?: number
  }[]
  subBlocks?: ApiClientRoutineBlock[]
}

/** Rutina asignada al cliente según el contrato del API. */
export type ApiClientRoutine = {
  idRoutine: number
  name: string
  programId: number
  programName: string
  trainerId: number
  trainerName: string
  assignedAt: string
  isActive: boolean
  status: ClientRoutineStatus
  exercises: ApiExercise[]
  blocks: ApiClientRoutineBlock[]
}

/** Sesión registrada según el contrato del API. */
export type ApiWorkoutSession = {
  idSession: number
  routineId: number
  routineName: string
  programId: number
  programName: string
  executedAt: string
  durationMinutes: number
  completionRate: number
  overallNotes?: string
  exerciseResults: {
    exerciseId: number
    exerciseName: string
    intensity: ApiIntensityLevel
    completed: boolean
    completedSets?: number
    notes?: string
  }[]
}

/** Entrenador disponible según el contrato del API. */
export type ApiTrainerOption = {
  idTrainer: number
  name: string
  specialty: string
}

/** Solicitud de ajuste según el contrato del API. */
export type ApiAdjustmentRequest = {
  idRequest: number
  routineId: number
  routineName: string
  trainerId: number
  trainerName: string
  reason: string
  status: AdjustmentRequestStatus
  requestedAt: string
  trainerResponse?: string
  resolvedAt?: string
}

/** Reporte de progreso según el contrato del API. */
export type ApiClientProgressReport = {
  totalSessions: number
  averageCompletionRate: number
  totalMinutes: number
  byIntensity: {
    intensity: ApiIntensityLevel
    totalExercises: number
    completedExercises: number
    completionRate: number
  }[]
  history: SessionProgressRow[]
}

/** Convierte un programa del API a la entidad de dominio. */
export function mapClientProgram(program: ApiClientProgram): ClientProgram {
  return {
    id: program.idProgram,
    name: program.name,
    objective: program.objective,
    enrolledAt: program.enrolledAt,
    active: program.active,
  }
}

/** Convierte el perfil del cliente del API a la entidad de dominio. */
export function mapClientProfile(profile: ApiClientProfile): ClientProfile {
  return {
    idUser: profile.idUser,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    age: profile.age,
    gender: profile.gender,
    location: profile.location,
    active: profile.active,
    registerDate: profile.registerDate,
    enrolledPrograms: profile.enrolledPrograms.map(mapClientProgram),
  }
}

/** Convierte recursivamente un bloque variable de rutina del API al dominio. */
export function mapRoutineBlock(block: ApiClientRoutineBlock): ClientRoutineBlock {
  return {
    id: block.id,
    kind: block.kind,
    title: block.title,
    rounds: block.rounds,
    restSeconds: block.restSeconds,
    notes: block.notes,
    exercises: block.exercises.map((exercise) => ({
      idExercise: exercise.idExercise,
      sets: exercise.sets,
      repetitions: exercise.repetitions,
      durationSeconds: exercise.durationSeconds,
      restSeconds: exercise.restSeconds,
    })),
    subBlocks: block.subBlocks?.map(mapRoutineBlock),
  }
}

/** Convierte una rutina asignada del API a la entidad de dominio. */
export function mapClientRoutine(routine: ApiClientRoutine): ClientRoutine {
  return {
    id: routine.idRoutine,
    name: routine.name,
    programId: routine.programId,
    programName: routine.programName,
    trainerId: routine.trainerId,
    trainerName: routine.trainerName,
    assignedAt: routine.assignedAt,
    isActive: routine.isActive,
    status: routine.status,
    exercises: routine.exercises.map(mapExercise),
    blocks: routine.blocks.map(mapRoutineBlock),
  }
}

/** Convierte una sesión registrada del API a la entidad de dominio. */
export function mapWorkoutSession(session: ApiWorkoutSession): WorkoutSession {
  return {
    id: session.idSession,
    routineId: session.routineId,
    routineName: session.routineName,
    programId: session.programId,
    programName: session.programName,
    executedAt: session.executedAt,
    durationMinutes: session.durationMinutes,
    completionRate: session.completionRate,
    overallNotes: session.overallNotes,
    exerciseResults: session.exerciseResults.map((result) => ({
      exerciseId: result.exerciseId,
      exerciseName: result.exerciseName,
      intensity: intensityFromApi[result.intensity],
      completed: result.completed,
      completedSets: result.completedSets,
      notes: result.notes,
    })),
  }
}

/** Convierte un entrenador del API a la entidad de dominio. */
export function mapTrainerOption(trainer: ApiTrainerOption): TrainerOption {
  return {
    id: trainer.idTrainer,
    name: trainer.name,
    specialty: trainer.specialty,
  }
}

/** Convierte una solicitud de ajuste del API a la entidad de dominio. */
export function mapAdjustmentRequest(
  request: ApiAdjustmentRequest,
): RoutineAdjustmentRequest {
  return {
    id: request.idRequest,
    routineId: request.routineId,
    routineName: request.routineName,
    trainerId: request.trainerId,
    trainerName: request.trainerName,
    reason: request.reason,
    status: request.status,
    requestedAt: request.requestedAt,
    trainerResponse: request.trainerResponse,
    resolvedAt: request.resolvedAt,
  }
}

/** Convierte el reporte de progreso del API a la entidad de dominio. */
export function mapClientProgressReport(
  report: ApiClientProgressReport,
): ClientProgressReport {
  const byIntensity: IntensityProgressMetric[] = report.byIntensity.map((item) => ({
    intensity: intensityFromApi[item.intensity],
    totalExercises: item.totalExercises,
    completedExercises: item.completedExercises,
    completionRate: item.completionRate,
  }))

  return {
    totalSessions: report.totalSessions,
    averageCompletionRate: report.averageCompletionRate,
    totalMinutes: report.totalMinutes,
    byIntensity,
    history: report.history,
  }
}