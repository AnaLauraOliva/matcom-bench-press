import type {
  ClientProfile,
  GymProgram,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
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

  /** Obtiene las rutinas asignadas al cliente con su estructura de bloques. */
  getRoutines(): Promise<ClientRoutine[]>

  /** Lista entrenadores elegibles para ajustar una rutina concreta. */
  getEligibleTrainersForRoutine(routineId: number): Promise<TrainerOption[]>

  /** Lista las solicitudes de ajuste del cliente autenticado. */
  getAdjustmentRequests(): Promise<RoutineAdjustmentRequest[]>

  /** Obtiene el historial de sesiones ejecutadas por el cliente. */
  getSessions(idUser: number): Promise<WorkoutSession[]>

  /** Obtiene el reporte consolidado de progreso filtrado por programa y/o rutina. */
  getProgressReport(
    idUser: number,
    programId?: number,
    routineId?: number,
  ): Promise<ClientProgressReport>
}

/**
 * Puerto de comandos (Commands) del módulo de cliente (CQRS).
 */
export interface ClientCommandRepository {
  /** Actualiza los datos editables del perfil del cliente. */
  updateProfile(idUser: number, input: UpdateClientProfileInput): Promise<ClientProfile>

  /** Desactiva de forma lógica la cuenta del cliente. */
  deactivateAccount(idUser: number): Promise<void>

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