import type { IntensityLevel } from './Exercise'
import type {
  RoutineStructureBlock,
  RoutineValidationStatus,
} from './Routine'

/** Estado de asignación de una rutina para el cliente. */
export type ClientRoutineAssignmentState = 'Activo' | 'Inactivo' | 'Completado'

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
  isActive: boolean
  assignmentState?: ClientRoutineAssignmentState
}

/** Rutina aprobada disponible en un programa que aún no está asignada al cliente. */
export type AvailableProgramRoutine = {
  id: number
  name: string
  date: string
  creatorName: string
  programNames: string[]
}

/** Tipos de solicitud de asignación de rutina. */
export type RoutineAssignmentRequestType = 'ASIGNAR' | 'REASIGNAR' | 'DESASIGNAR'

/** Solicitud pendiente de asignación de rutina creada por el cliente. */
export type ClientRoutineAssignmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  date: string
  type: RoutineAssignmentRequestType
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
  date?: string
  durationMinutes: number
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

/** Fila del reporte de ejercicios con mayor tasa de abandono (`RF-28`). */
export type AbandonedExerciseMetric = {
  rank: number
  exerciseId: number
  name: string
  creator: { id: number; name: string }
  programs: { id: number; name: string }[]
  assignedClients: number
  abandonedClients: number
  abandonmentRate: number
}

/** Reporte de abandono de ejercicios (`GET /api/report/exercise-abandonment`). */
export type ExerciseAbandonmentReport = {
  generatedAt: string
  period: {
    months: number
    cutoffDate: string
  }
  summary: {
    exercisesAnalyzed: number
    assignments: number
    abandonedAssignments: number
    abandonmentRate: number
  }
  exercises: AbandonedExerciseMetric[]
}