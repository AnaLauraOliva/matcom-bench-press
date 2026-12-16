import type {
  ClientGender,
  ClientProfile,
  ClientProgram,
  GymProgram,
  ProgramEnrollmentRequest,
} from '../../../domain/entities/ClientProfile'
import type {
  AdjustmentRequestStatus,
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ExerciseAbandonmentReport,
  IntensityProgressMetric,
  RoutineAdjustmentRequest,
  SessionProgressRow,
  TrainerOption,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../../domain/entities/Exercise'
import type { Location } from '../../../domain/entities/Location'
import {
  mapRoutine,
  mapRoutineStructure,
  type ApiIntensityLevel,
  type ApiProgram,
  type ApiRoutineDetail,
  type ApiRoutineSummary,
} from '../shared/httpMappers'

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

/** Sesión de entrenamiento devuelta por `GET /api/sessions` y `POST /api/sessions`. */
export type ApiTrainingSession = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  programs: {
    id: number
    name: string
  }[]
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

/** Página de sesiones devuelta por `GET /api/sessions`. */
export type ApiTrainingSessionPage = {
  items: ApiTrainingSession[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Reporte de progreso devuelto por `GET /api/report/progress`. */
export type ApiProgressReport = {
  client: { id: number; name: string } | null
  summary: {
    sessions: number
    totalMinutes: number
    averageDurationMinutes: number
    averageCompletionRate: number
    completedExercises: number
    executedExercises: number
    totalRoutineExercises: number
    firstSessionDate: string | null
    lastSessionDate: string | null
  }
  byProgram: {
    programId: number
    programName: string
    sessions: number
    totalMinutes: number
    averageDurationMinutes: number
    averageCompletionRate: number
    completedExercises: number
    executedExercises: number
    totalRoutineExercises: number
    firstSessionDate: string | null
    lastSessionDate: string | null
  }[]
  recentSessions: {
    id: number
    clientId: number
    clientName: string
    routineId: number
    routineName: string
    date: string
    durationMinutes: number
    completionRate: number
    executedExercises: number
    completedExercises: number
    totalRoutineExercises: number
  }[]
}

/** Reporte RF-28 devuelto por `GET /api/report/exercise-abandonment`. */
export type ApiExerciseAbandonmentReport = {
  generatedAt: string
  period: { months: number; cutoffDate: string }
  summary: {
    exercisesAnalyzed: number
    assignments: number
    abandonedAssignments: number
    abandonmentRate: number
  }
  exercises: {
    rank: number
    exerciseId: number
    name: string
    creator: { id: number; name: string }
    programs: { id: number; name: string }[]
    assignedClients: number
    abandonedClients: number
    abandonmentRate: number
  }[]
}

/** Convierte el reporte de abandono al subconjunto que muestra el panel del cliente. */
export function mapExerciseAbandonmentReport(
  report: ApiExerciseAbandonmentReport,
): ExerciseAbandonmentReport {
  return {
    period: { cutoffDate: report.period.cutoffDate.slice(0, 10) },
    summary: { abandonmentRate: report.summary.abandonmentRate },
    exercises: report.exercises.map((exercise) => ({
      rank: exercise.rank,
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      creator: { name: exercise.creator.name },
      programs: exercise.programs.map((program) => ({ name: program.name })),
      assignedClients: exercise.assignedClients,
      abandonedClients: exercise.abandonedClients,
      abandonmentRate: exercise.abandonmentRate,
    })),
  }
}

/** Reporte de desempeño por intensidad devuelto por `GET /api/report/routine-performance`. */
export type ApiRoutinePerformanceReport = {
  summary: {
    totalRoutines: number
    totalSessions: number
    totalClients: number
    averageCompletionRate: number | null
    byIntensity: {
      intensity: ApiIntensityLevel
      level: number
      plannedExecutions: number
      completedExecutions: number
      completionRate: number | null
    }[]
  }
}

/** Solicitud pendiente de inscripción a programa devuelta por `/api/request/training_program`. */
export type ApiEnrollmentRequest = {
  id: number
  clientId: number
  clientName: string
  programId: number
  programName: string
  date: string
  type: ProgramEnrollmentRequest['type']
}

/** Solicitud pendiente de asignación de rutina devuelta por `/api/request/routine_assignment`. */
export type ApiRoutineAssignmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  date: string
  type: ClientRoutineAssignmentRequest['type']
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
  creatorSpecialty?: string,
  isActive?: boolean,
): ClientRoutine {
  const mappedSummary = mapRoutine(summary)
  const structure = detail
    ? mapRoutineStructure(detail)
    : { blocks: [], hasStructure: false }

  const assignmentState = summary.assignmentState ?? detail?.assignmentState
  const resolvedActive =
    isActive ??
    summary.active ??
    detail?.active ??
    (assignmentState !== undefined ? assignmentState === 'Activo' : false)

  return {
    id: mappedSummary.id,
    name: mappedSummary.name,
    date: mappedSummary.date.slice(0, 10),
    idCreator: mappedSummary.idCreator,
    creatorName: mappedSummary.creatorName,
    creatorSpecialty:
      creatorSpecialty ?? summary.creatorSpecialty ?? detail?.creatorSpecialty ?? '',
    programNames: mappedSummary.programNames,
    validationStatus: mappedSummary.validationStatus,
    blocks: structure.blocks,
    hasStructure: structure.hasStructure,
    assignmentState,
    isActive: resolvedActive,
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

/** Convierte un programa del catálogo (`GET /api/programs`) al dominio del cliente. */
export function mapGymProgram(program: ApiProgram): GymProgram {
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

/** Convierte una solicitud pendiente de inscripción (`/api/request/training_program`) al dominio. */
export function mapEnrollmentRequest(
  request: ApiEnrollmentRequest,
): ProgramEnrollmentRequest {
  return {
    id: request.id,
    clientId: request.clientId,
    clientName: request.clientName,
    programId: request.programId,
    programName: request.programName,
    date: request.date.slice(0, 10),
    type: request.type,
  }
}

/** Convierte una rutina disponible de `GET /api/programs/:id/routines` al dominio. */
export function mapAvailableProgramRoutine(
  routine: ApiRoutineSummary,
  programId: number,
  programName: string,
): AvailableProgramRoutine {
  return {
    id: routine.id,
    name: routine.name,
    programId,
    programName,
  }
}

/** Convierte una solicitud de asignación de rutina (`/api/request/routine_assignment`) al dominio. */
export function mapRoutineAssignmentRequest(
  request: ApiRoutineAssignmentRequest,
): ClientRoutineAssignmentRequest {
  return {
    id: request.id,
    clientId: request.clientId,
    clientName: request.clientName,
    routineId: request.routineId,
    routineName: request.routineName,
    date: request.date.slice(0, 10),
    type: request.type,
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

/** Convierte una sesión de `/api/sessions` al modelo de dominio. */
export function mapTrainingSession(
  session: ApiTrainingSession,
  intensityByExerciseId?: ReadonlyMap<number, IntensityLevel>,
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
    completionRate: session.completionRate,
    overallNotes: session.observations ?? undefined,
    exerciseResults: session.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.exerciseName,
      intensity: intensityByExerciseId?.get(exercise.exerciseId) ?? 'Medio',
      completed: exercise.completed,
      notes: exercise.notes ?? undefined,
    })),
  }
}

/** Combina `/api/report/progress`, `/api/report/routine-performance` y `/api/sessions`. */
export function mapClientProgressReport(
  progress: ApiProgressReport,
  performance: ApiRoutinePerformanceReport,
  sessions: readonly ApiTrainingSession[],
  programId?: number,
): ClientProgressReport {
  const enrolledProgramsById = new Map(
    progress.byProgram.map((item) => [item.programId, item.programName]),
  )
  const sessionProgramsById = new Map(
    sessions.map((item) => [item.id, item.programs]),
  )

  const intensityMap = new Map(
    performance.summary.byIntensity.map((item) => [
      intensityFromApi[item.intensity],
      item,
    ]),
  )

  const byIntensity: IntensityProgressMetric[] = INTENSITY_ORDER.map(
    (level) => {
      const metric = intensityMap.get(level)
      return {
        intensity: level,
        totalExercises: metric?.plannedExecutions ?? 0,
        completedExercises: metric?.completedExecutions ?? 0,
        completionRate:
          metric?.completionRate != null
            ? Math.round(metric.completionRate)
            : 0,
      }
    },
  )

  const history: SessionProgressRow[] = progress.recentSessions.map((row) => {
    let programName = 'Programa asignado'
    if (programId !== undefined) {
      programName =
        enrolledProgramsById.get(programId) ?? 'Programa seleccionado'
    } else {
      const rawPrograms = sessionProgramsById.get(row.id) ?? []
      const enrolled =
        enrolledProgramsById.size > 0
          ? rawPrograms.filter((item) => enrolledProgramsById.has(item.id))
          : rawPrograms
      const names = (enrolled.length > 0 ? enrolled : rawPrograms).map(
        (item) => item.name,
      )
      if (names.length > 0) {
        programName = names.join(', ')
      }
    }

    return {
      sessionId: row.id,
      executedAt: row.date.slice(0, 10),
      routineName: row.routineName,
      programName,
      durationMinutes: row.durationMinutes,
      completedCount: row.completedExercises,
      totalCount: row.totalRoutineExercises || row.executedExercises,
      completionRate: row.completionRate,
    }
  })

  return {
    totalSessions: progress.summary.sessions,
    averageCompletionRate: Math.round(progress.summary.averageCompletionRate),
    totalMinutes: progress.summary.totalMinutes,
    byIntensity,
    history,
  }
}