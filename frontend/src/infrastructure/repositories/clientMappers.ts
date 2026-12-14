import type {
  ClientGender,
  ClientProfile,
  ClientProgram,
  EnrollmentRequestType,
  GymProgram,
  ProgramEnrollmentRequest,
} from '../../domain/entities/ClientProfile'
import type {
  AdjustmentRequestStatus,
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ClientRoutineAssignmentState,
  ExerciseAbandonmentReport,
  IntensityProgressMetric,
  RoutineAdjustmentRequest,
  RoutineAssignmentRequestType,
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

/** Solicitud de inscripción devuelta por `/api/request/training_program`. */
export type ApiEnrollmentRequest = {
  id: number
  clientId: number
  clientName: string
  programId: number
  programName: string
  date: string
  type: EnrollmentRequestType
}

/** Solicitud de asignación de rutina devuelta por `/api/request/routine_assignment`. */
export type ApiRoutineAssignmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  date: string
  type: RoutineAssignmentRequestType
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

/** Sesión devuelta por `POST /api/sessions` y `GET /api/sessions`. */
export type ApiTrainingSession = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  programs: { id: number; name: string }[]
  date: string
  durationMinutes: number
  observations: string | null
  exercises: {
    exerciseId: number
    exerciseName: string
    completed: boolean
    notes: string | null
  }[]
  executedExercisesCount: number
  completedExercisesCount: number
  totalRoutineExercises: number
  completionRate: number
}

/** Respuesta de `GET /api/report/progress`. */
export type ApiProgressReportResponse = {
  summary: {
    sessions: number
    totalMinutes: number
    averageCompletionRate: number
  }
  recentSessions: {
    id: number
    routineId: number
    routineName: string
    date: string
    durationMinutes: number
    completedExercises: number
    totalRoutineExercises: number
    completionRate: number
  }[]
}

/** Respuesta de `GET /api/report/routine-performance`. */
export type ApiRoutinePerformanceResponse = {
  summary: {
    byIntensity: {
      intensity: ApiIntensityLevel
      plannedExecutions: number
      completedExecutions: number
      completionRate: number | null
    }[]
  }
}

/** Respuesta de `GET /api/report/exercise-abandonment`. */
export type ApiExerciseAbandonmentResponse = ExerciseAbandonmentReport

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

/** Convierte una solicitud de inscripción a programa. */
export function mapEnrollmentRequest(
  request: ApiEnrollmentRequest,
): ProgramEnrollmentRequest {
  return {
    ...request,
    date: request.date.slice(0, 10),
  }
}

/** Convierte una solicitud de asignación de rutina. */
export function mapRoutineAssignmentRequest(
  request: ApiRoutineAssignmentRequest,
): ClientRoutineAssignmentRequest {
  return {
    ...request,
    date: request.date.slice(0, 10),
  }
}

/** Convierte un resumen de rutina disponible para solicitar asignación. */
export function mapAvailableProgramRoutine(
  summary: ApiRoutineSummary,
): AvailableProgramRoutine {
  return {
    id: summary.id,
    name: summary.name,
    date: summary.date.slice(0, 10),
    creatorName: summary.creatorName,
    programNames: summary.programNames,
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
  assignmentState?: ClientRoutineAssignmentState,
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
    assignmentState,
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

/** Convierte una sesión de `ITrainingSessionResponse` al dominio del cliente. */
export function mapTrainingSession(
  session: ApiTrainingSession,
): WorkoutSession {
  return {
    id: session.id,
    routineId: session.routineId,
    routineName: session.routineName,
    programName:
      session.programs.map((program) => program.name).join(', ') ||
      'Programa asignado',
    executedAt: session.date.slice(0, 10),
    durationMinutes: session.durationMinutes,
    completionRate: Math.round(session.completionRate),
    overallNotes: session.observations ?? undefined,
    exerciseResults: session.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.exerciseName,
      intensity: 'Medio',
      completed: exercise.completed,
      notes: exercise.notes ?? undefined,
    })),
  }
}

/**
 * Combina la respuesta de `/api/report/progress` y `/api/report/routine-performance`
 * en la entidad `ClientProgressReport`.
 */
export function mapBackendProgressReport(
  progress: ApiProgressReportResponse,
  routinePerformance: ApiRoutinePerformanceResponse,
  routineProgramsById: ReadonlyMap<number, string>,
): ClientProgressReport {
  const byIntensityMap = new Map(
    routinePerformance.summary.byIntensity.map((item) => [
      intensityFromApi[item.intensity],
      item,
    ]),
  )

  const byIntensity: IntensityProgressMetric[] = INTENSITY_ORDER.map(
    (level) => {
      const entry = byIntensityMap.get(level)
      return {
        intensity: level,
        totalExercises: entry?.plannedExecutions ?? 0,
        completedExercises: entry?.completedExecutions ?? 0,
        completionRate: Math.round(entry?.completionRate ?? 0),
      }
    },
  )

  const history: SessionProgressRow[] = progress.recentSessions.map((row) => ({
    sessionId: row.id,
    executedAt: row.date.slice(0, 10),
    routineName: row.routineName,
    programName: routineProgramsById.get(row.routineId) ?? 'Programa asignado',
    durationMinutes: row.durationMinutes,
    completedCount: row.completedExercises,
    totalCount: row.totalRoutineExercises,
    completionRate: Math.round(row.completionRate),
  }))

  return {
    totalSessions: progress.summary.sessions,
    averageCompletionRate: Math.round(progress.summary.averageCompletionRate),
    totalMinutes: progress.summary.totalMinutes,
    byIntensity,
    history,
  }
}

/** Normaliza las fechas del reporte de abandono de ejercicios. */
export function mapExerciseAbandonmentReport(
  report: ApiExerciseAbandonmentResponse,
): ExerciseAbandonmentReport {
  return {
    ...report,
    generatedAt: report.generatedAt.slice(0, 10),
    period: {
      months: report.period.months,
      cutoffDate: report.period.cutoffDate.slice(0, 10),
    },
  }
}

/**
 * Construye el reporte de progreso en memoria (usado exclusivamente por `MockClientRepository`).
 */
export function buildProgressReportFromSessions(
  sessions: WorkoutSession[],
  programName?: string,
  routineId?: number,
  dateFrom?: string,
  dateTo?: string,
): ClientProgressReport {
  const filtered = sessions.filter((session) => {
    if (programName && !session.programName.includes(programName)) return false
    if (routineId !== undefined && session.routineId !== routineId) return false
    if (dateFrom && session.executedAt < dateFrom) return false
    if (dateTo && session.executedAt > dateTo) return false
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