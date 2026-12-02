import type { Exercise, IntensityLevel } from './Exercise'
import type { RoutineBlockKind } from './GeneratedRoutine'

/**
 * Ejercicio asignado dentro de un bloque de rutina.
 * Puede indicar repeticiones, series o duración en segundos según el bloque.
 */
export type ClientRoutineBlockExercise = {
  idExercise: number
  sets?: number
  repetitions?: number
  durationSeconds?: number
  restSeconds?: number
}

/**
 * Bloque estructural de una rutina de entrenamiento.
 * Soporta composición recursiva (`subBlocks`) para representar circuitos anidados.
 */
export type ClientRoutineBlock = {
  id: string
  kind: RoutineBlockKind
  title: string
  rounds?: number
  restSeconds?: number
  notes?: string
  exercises: ClientRoutineBlockExercise[]
  subBlocks?: ClientRoutineBlock[]
}

/** Estado del ciclo de vida de una rutina asignada al cliente. */
export type ClientRoutineStatus = 'Aprobada' | 'En ajuste'

/** Rutina asignada a un cliente para un programa de entrenamiento. */
export type ClientRoutine = {
  id: number
  name: string
  programId: number
  programName: string
  trainerId: number
  trainerName: string
  assignedAt: string
  isActive: boolean
  status: ClientRoutineStatus
  exercises: Exercise[]
  blocks: ClientRoutineBlock[]
}

/** Resultado individual de un ejercicio durante una sesión registrada. */
export type SessionExerciseResult = {
  exerciseId: number
  exerciseName: string
  intensity: IntensityLevel
  completed: boolean
  completedSets?: number
  notes?: string
}

/** Sesión de entrenamiento ejecutada y almacenada para una rutina. */
export type WorkoutSession = {
  id: number
  routineId: number
  routineName: string
  programId: number
  programName: string
  executedAt: string
  durationMinutes: number
  completionRate: number
  overallNotes?: string
  exerciseResults: SessionExerciseResult[]
}

/** Datos enviados para registrar la ejecución de una sesión. */
export type LogWorkoutSessionInput = {
  routineId: number
  durationMinutes: number
  overallNotes?: string
  exerciseResults: {
    exerciseId: number
    intensity: IntensityLevel
    completed: boolean
    completedSets?: number
    notes?: string
  }[]
}

/** Entrenador disponible para atender una solicitud de ajuste. */
export type TrainerOption = {
  id: number
  name: string
  specialty: string
}

/** Estado de una solicitud virtual de ajuste de rutina. */
export type AdjustmentRequestStatus = 'Pendiente' | 'En revisión' | 'Aplicado' | 'Rechazado'

/** Solicitud de ajuste manual de rutina realizada por el cliente. */
export type RoutineAdjustmentRequest = {
  id: number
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

/** Datos necesarios para crear una solicitud de ajuste de rutina. */
export type RequestRoutineAdjustmentInput = {
  routineId: number
  trainerId: number
  reason: string
}

/** Métrica agregada de desempeño según el nivel de intensidad. */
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

/** Reporte consolidado de progreso del cliente (general o por programa). */
export type ClientProgressReport = {
  totalSessions: number
  averageCompletionRate: number
  totalMinutes: number
  byIntensity: IntensityProgressMetric[]
  history: SessionProgressRow[]
}