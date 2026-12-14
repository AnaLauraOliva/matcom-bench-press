import type {
  ClientGender,
  ClientProfile,
  ClientProgram,
  GymProgram,
} from '../../domain/entities/ClientProfile'
import type {
  AdjustmentRequestStatus,
  ClientProgressReport,
  ClientRoutine,
  IntensityProgressMetric,
  RoutineAdjustmentRequest,
  SessionProgressRow,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../domain/entities/Exercise'
import type { Location } from '../../domain/entities/Location'
import {
  mapRoutine,
  mapRoutineStructure,
  type ApiIntensityLevel,
  type ApiRoutineDetail,
  type ApiRoutineSummary,
} from './httpMappers'

const INTENSITY_ORDER: IntensityLevel[] = ['Bajo', 'Medio', 'Alto']

const intensityFromApi: Record<ApiIntensityLevel, IntensityLevel> = {
  BAJA: 'Bajo',
  MEDIA: 'Medio',
  ALTA: 'Alto',
}

/** Detalle de usuario cliente devuelto por `GET /api/users/:id`. */
export type ApiClientUserDetails = {
  idUser: number
  name: string
  email: string
  phone: string
  active: boolean
  registerDate: string
  role: 'CLIENT'
  age: number
  gender: ClientGender
  location: Location
}

/** Inscripción a programa devuelta por `GET /api/clients/:id/programs`. */
export type ApiClientProgramEnrollment = {
  programId: number
  programName: string
  programObjective: string
  programActive: boolean
  state: string
  registrationDate: string
}

/** Programa devuelto por `GET /api/programs`. */
export type ApiGymProgram = {
  programId: number
  name: string
  objective: string
  description: string
  active: boolean
  routineCount: number
  enrolledClientsCount: number
}

/** Entrenador elegible devuelto por `GET /api/routines/:id/adjustment-trainers`. */
export type ApiAdjustmentTrainerOption = {
  trainerId: number
  name: string
  specialty: string
  isHeadTrainer: boolean
}

/** Solicitud de ajuste devuelta por `/api/adjustment-requests`. */
export type ApiAdjustmentRequest = {
  id: number
  clientId: number
  clientName: string
  trainerId: number
  trainerName: string
  routineId: number
  routineName: string
  reason: string | null
  result: string | null
  state: AdjustmentRequestStatus
  date: string
  resolvedAt: string | null
}

/** Sesión devuelta por el futuro endpoint de sesiones del cliente. */
export type ApiWorkoutSession = {
  id: number
  routineId: number
  routineName: string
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

/** Convierte una inscripción del API al modelo de dominio. */
export function mapClientProgram(
  enrollment: ApiClientProgramEnrollment,
): ClientProgram {
  return {
    programId: enrollment.programId,
    programName: enrollment.programName,
    programObjective: enrollment.programObjective,
    programActive: enrollment.programActive,
    state: enrollment.state,
    registrationDate: enrollment.registrationDate.slice(0, 10),
  }
}

/** Convierte un programa del catálogo general al modelo de dominio. */
export function mapGymProgram(program: ApiGymProgram): GymProgram {
  return {
    programId: program.programId,
    name: program.name,
    objective: program.objective,
    description: program.description,
    active: program.active,
    routineCount: program.routineCount,
    enrolledClientsCount: program.enrolledClientsCount,
  }
}

/** Combina el perfil de `/api/users/:id` con sus inscripciones en `/api/clients/:id/programs`. */
export function mapClientProfile(
  user: ApiClientUserDetails,
  enrollments: ApiClientProgramEnrollment[],
): ClientProfile {
  return {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
    phone: user.phone,
    age: user.age,
    gender: user.gender,
    location: user.location,
    active: user.active,
    registerDate: user.registerDate.slice(0, 10),
    enrolledPrograms: enrollments.map(mapClientProgram),
  }
}

/** Convierte una rutina resumida y su estructura de MongoDB al dominio del cliente. */
export function mapClientRoutine(
  summary: ApiRoutineSummary,
  detail: ApiRoutineDetail | null,
  creatorSpecialty: string,
  isActive: boolean,
): ClientRoutine {
  const mappedSummary = mapRoutine(summary)
  const structure = detail
    ? mapRoutineStructure(detail)
    : { blocks: [], hasStructure: false }

  return {
    id: mappedSummary.id,
    name: mappedSummary.name,
    date: mappedSummary.date.slice(0, 10),
    idCreator: mappedSummary.idCreator,
    creatorName: mappedSummary.creatorName,
    creatorSpecialty,
    programNames: mappedSummary.programNames,
    validationStatus: mappedSummary.validationStatus,
    blocks: structure.blocks,
    hasStructure: structure.hasStructure,
    isActive,
  }
}

/** Convierte un entrenador elegible de ajuste al dominio. */
export function mapTrainerOption(
  trainer: ApiAdjustmentTrainerOption,
): TrainerOption {
  return {
    trainerId: trainer.trainerId,
    name: trainer.name,
    specialty: trainer.specialty,
    isHeadTrainer: trainer.isHeadTrainer,
  }
}

/** Convierte una solicitud de ajuste al dominio. */
export function mapAdjustmentRequest(
  request: ApiAdjustmentRequest,
): RoutineAdjustmentRequest {
  return {
    id: request.id,
    clientId: request.clientId,
    clientName: request.clientName,
    trainerId: request.trainerId,
    trainerName: request.trainerName,
    routineId: request.routineId,
    routineName: request.routineName,
    reason: request.reason,
    result: request.result,
    state: request.state,
    date: request.date.slice(0, 10),
    resolvedAt: request.resolvedAt ? request.resolvedAt.slice(0, 10) : null,
  }
}

/** Convierte una sesión del API al dominio. */
export function mapWorkoutSession(session: ApiWorkoutSession): WorkoutSession {
  return {
    id: session.id,
    routineId: session.routineId,
    routineName: session.routineName,
    programName: session.programName,
    executedAt: session.executedAt.slice(0, 10),
    durationMinutes: session.durationMinutes,
    completionRate: session.completionRate,
    overallNotes: session.overallNotes,
    exerciseResults: session.exerciseResults.map((result) => ({
      ...result,
      intensity: intensityFromApi[result.intensity],
    })),
  }
}

/**
 * Construye el reporte de progreso a partir de una lista de sesiones.
 * Admite filtrado opcional por nombre de programa y/o identificador de rutina.
 */
export function buildProgressReportFromSessions(
  sessions: WorkoutSession[],
  programName?: string,
  routineId?: number,
): ClientProgressReport {
  const filtered = sessions.filter((session) => {
    if (programName && session.programName !== programName) return false
    if (routineId !== undefined && session.routineId !== routineId) return false
    return true
  })

  const totalSessions = filtered.length
  const totalMinutes = filtered.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  )
  const averageCompletionRate =
    totalSessions > 0
      ? Math.round(
          filtered.reduce((sum, session) => sum + session.completionRate, 0) /
            totalSessions,
        )
      : 0

  const byIntensity: IntensityProgressMetric[] = INTENSITY_ORDER.map(
    (level) => {
      const entries = filtered.flatMap((session) =>
        session.exerciseResults.filter((result) => result.intensity === level),
      )
      const totalExercises = entries.length
      const completedExercises = entries.filter((entry) => entry.completed).length

      return {
        intensity: level,
        totalExercises,
        completedExercises,
        completionRate:
          totalExercises > 0
            ? Math.round((completedExercises / totalExercises) * 100)
            : 0,
      }
    },
  )

  const history: SessionProgressRow[] = filtered.map((session) => ({
    sessionId: session.id,
    executedAt: session.executedAt,
    routineName: session.routineName,
    programName: session.programName,
    durationMinutes: session.durationMinutes,
    completedCount: session.exerciseResults.filter((item) => item.completed)
      .length,
    totalCount: session.exerciseResults.length,
    completionRate: session.completionRate,
  }))

  return {
    totalSessions,
    averageCompletionRate,
    totalMinutes,
    byIntensity,
    history,
  }
}