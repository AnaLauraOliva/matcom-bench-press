import type {
  ClientProfile,
  GymProgram,
  ProgramEnrollmentRequest,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ExerciseAbandonmentReport,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'

/**
 * Puerto de consultas (Queries) del módulo de cliente (CQRS).
 */
export interface ClientQueryRepository {
  /** Obtiene el perfil del cliente y sus programas inscritos. */
  getProfileById(idUser: number): Promise<ClientProfile>

  /** Obtiene el catálogo general de programas de entrenamiento del gimnasio. */
  getGymPrograms(): Promise<GymProgram[]>

  /** Lista las solicitudes pendientes de inscripción a programas del cliente. */
  getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]>

  /** Obtiene las rutinas asignadas al cliente con su estructura de bloques. */
  getRoutines(): Promise<ClientRoutine[]>

  /** Lista rutinas aprobadas de un programa aún no asignadas al cliente. */
  getAvailableRoutinesForProgram(
    programId: number,
  ): Promise<AvailableProgramRoutine[]>

  /** Lista las solicitudes pendientes de asignación de rutinas del cliente. */
  getRoutineAssignmentRequests(): Promise<ClientRoutineAssignmentRequest[]>

  /** Lista entrenadores elegibles para ajustar una rutina concreta. */
  getEligibleTrainersForRoutine(routineId: number): Promise<TrainerOption[]>

  /** Lista las solicitudes de ajuste del cliente autenticado. */
  getAdjustmentRequests(): Promise<RoutineAdjustmentRequest[]>

  /** Obtiene el historial de sesiones ejecutadas por el cliente. */
  getSessions(idUser: number): Promise<WorkoutSession[]>

  /** Obtiene el reporte consolidado de progreso filtrado por programa, rutina y fechas. */
  getProgressReport(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ClientProgressReport>

  /** Obtiene el top de ejercicios con mayor tasa de abandono (`RF-28`). */
  getExerciseAbandonmentReport(
    programId?: number,
  ): Promise<ExerciseAbandonmentReport>

  /** Descarga el reporte consolidado de progreso directamente en PDF (`?format=pdf`). */
  downloadProgressReportPdf?(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
    fallbackFileName?: string,
  ): Promise<void>
}

/**
 * Puerto de comandos (Commands) del módulo de cliente (CQRS).
 */
export interface ClientCommandRepository {
  /** Actualiza los datos editables del perfil del cliente. */
  updateProfile(idUser: number, input: UpdateClientProfileInput): Promise<ClientProfile>

  /** Desactiva de forma lógica la cuenta del cliente. */
  deactivateAccount(idUser: number): Promise<void>

  /** Solicita inscripción (`ASIGNAR`) a un programa donde aún no está inscrito. */
  requestProgramEnrollment(
    clientId: number,
    programId: number,
  ): Promise<ProgramEnrollmentRequest>

  /** Solicita cambio de estado (`Activo` -> reasignar, `Inactivo` -> baja) en un programa inscrito. */
  requestProgramStateChange(
    clientId: number,
    programId: number,
    state: 'Activo' | 'Inactivo',
  ): Promise<ProgramEnrollmentRequest>

  /** Cancela una solicitud pendiente de inscripción a programa. */
  cancelEnrollmentRequest(requestId: number): Promise<void>

  /** Solicita asignación (`ASIGNAR`) de una rutina aprobada de sus programas. */
  requestRoutineAssignment(
    clientId: number,
    routineId: number,
  ): Promise<ClientRoutineAssignmentRequest>

  /** Cancela una solicitud pendiente de asignación de rutina. */
  cancelRoutineAssignmentRequest(requestId: number): Promise<void>

  /** Crea una solicitud virtual de ajuste de rutina. */
  requestRoutineAdjustment(
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest>

  /** Cancela una solicitud de ajuste abierta (`Pendiente` o `En revisión`). */
  cancelAdjustmentRequest(requestId: number): Promise<RoutineAdjustmentRequest>

  /** Registra una sesión de entrenamiento ejecutada. */
  logSession(idUser: number, input: LogWorkoutSessionInput): Promise<WorkoutSession>
}

/**
 * Contrato unificado del repositorio de cliente (ISP).
 */
export interface ClientRepository
  extends ClientQueryRepository,
    ClientCommandRepository {}