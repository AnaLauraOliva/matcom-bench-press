import type { RoutineAssignmentRequest } from './ClientAssignment'
import type { IntensityLevel } from './Exercise'
import type {
  RoutineStructureBlock,
  RoutineValidationStatus,
} from './Routine'

/** Estados posibles de asignación de una rutina al cliente. */
export type RoutineAssignmentState = 'Activo' | 'Inactivo' | 'Completado'

/** Rutina asignada al cliente junto con su estructura de bloques opcional. */
export type ClientRoutine = {
  id: number
  name: string
  date: string
  idCreator: number
  creatorName: string
  creatorSpecialty: string
  programNames: string[]
  validationStatus: RoutineValidationStatus
  blocks: RoutineStructureBlock[]
  hasStructure: boolean
  assignmentState?: RoutineAssignmentState
  isActive: boolean
}

/** Resultado individual de un ejercicio dentro de una sesión ejecutada. */
export type SessionExerciseResult = {
  exerciseId: number
  exerciseName: string
  intensity: IntensityLevel
  completed: boolean
  completedSets?: number
  notes?: string
}

/** Sesión de entrenamiento ejecutada por el cliente. */
export type WorkoutSession = {
  id: number
  routineId: number
  routineName: string
  programName: string
  executedAt: string
  durationMinutes: number
  completionRate: number
  overallNotes?: string
  exerciseResults: SessionExerciseResult[]
}

/** Datos de entrada para registrar una sesión ejecutada. */
export type LogWorkoutSessionInput = {
  routineId: number
  durationMinutes: number
  date?: string
  overallNotes?: string
  exerciseResults: {
    exerciseId: number
    exerciseName: string
    intensity: IntensityLevel
    completed: boolean
    completedSets?: number
    notes?: string
  }[]
}

/** Entrenador elegible para atender un ajuste de una rutina específica. */
export type TrainerOption = {
  trainerId: number
  name: string
  specialty: string
  isHeadTrainer: boolean
}

/** Estados reales de `Solicitud_Ajuste` definidos en el backend. */
export type AdjustmentRequestStatus =
  | 'Pendiente'
  | 'En revisión'
  | 'Aplicado'
  | 'Rechazado'
  | 'Cancelada'

/** Solicitud de ajuste de rutina tal como la devuelve el API. */
export type RoutineAdjustmentRequest = {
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

/** Datos para crear una solicitud de ajuste (`POST /api/adjustment-requests`). */
export type RequestRoutineAdjustmentInput = {
  routineId: number
  trainerId: number
  reason?: string
}

/** Métrica agregada de finalización por nivel de intensidad. */
export type IntensityProgressMetric = {
  intensity: IntensityLevel
  totalExercises: number
  completedExercises: number
  completionRate: number
}

/** Fila tabular del historial de progreso por sesión. */
export type SessionProgressRow = {
  sessionId: number
  executedAt: string
  routineName: string
  programName: string
  durationMinutes: number
  completedCount: number
  totalCount: number
  completionRate: number
}

/** Reporte consolidado de progreso del cliente. */
export type ClientProgressReport = {
  totalSessions: number
  averageCompletionRate: number
  totalMinutes: number
  byIntensity: IntensityProgressMetric[]
  history: SessionProgressRow[]
}

/** Rutina aprobada de un programa aún no asignada al cliente. */
export type AvailableProgramRoutine = {
  id: number
  name: string
  programId: number
  programName: string
}

/**
 * Solicitud pendiente de asignación de una rutina a un cliente.
 * El backend devuelve el tipo (`ASIGNAR`/`REASIGNAR`/`DESASIGNAR`) y la fecha;
 * todas las solicitudes listadas están pendientes.
 */
export type ClientRoutineAssignmentRequest = RoutineAssignmentRequest

/** Métrica de abandono de un ejercicio (RF-28). */
export type AbandonedExerciseMetric = {
  exerciseId: number
  name: string
  creator: { name: string }
  programs: { name: string }[]
  rank: number
  assignedClients: number
  abandonedClients: number
  abandonmentRate: number
}

/** Reporte de ejercicios con mayor tasa de abandono. */
export type ExerciseAbandonmentReport = {
  period: { cutoffDate: string }
  summary: { abandonmentRate: number }
  exercises: AbandonedExerciseMetric[]
}