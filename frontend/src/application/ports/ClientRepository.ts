import type {
  ClientProfile,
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
 * Puerto de consultas (Queries) para la información del cliente.
 * Agrupa exclusivamente operaciones de solo lectura (CQRS).
 */
export interface ClientQueryRepository {
  /** Obtiene el perfil detallado de un cliente a partir de su identificador. */
  getProfileById(idUser: number): Promise<ClientProfile>

  /** Obtiene las rutinas asignadas al cliente con su estructura de bloques. */
  getRoutines(idUser: number): Promise<ClientRoutine[]>

  /** Obtiene el historial de sesiones ejecutadas por el cliente. */
  getSessions(idUser: number): Promise<WorkoutSession[]>

  /** Lista los entrenadores disponibles para solicitar ajustes de rutina. */
  getAvailableTrainers(): Promise<TrainerOption[]>

  /** Obtiene las solicitudes de ajuste realizadas por el cliente y sus resultados. */
  getAdjustmentRequests(idUser: number): Promise<RoutineAdjustmentRequest[]>

  /** Obtiene el reporte consolidado de progreso, opcionalmente filtrado por programa. */
  getProgressReport(idUser: number, programId?: number): Promise<ClientProgressReport>
}

/**
 * Puerto de comandos (Commands) para las acciones del cliente.
 * Agrupa exclusivamente operaciones que modifican estado (CQRS).
 */
export interface ClientCommandRepository {
  /** Actualiza los datos editables del perfil del cliente. */
  updateProfile(idUser: number, input: UpdateClientProfileInput): Promise<ClientProfile>

  /** Desactiva de forma lógica la cuenta del cliente indicado. */
  deactivateAccount(idUser: number): Promise<void>

  /** Registra una sesión ejecutada ante una rutina asignada. */
  logSession(idUser: number, input: LogWorkoutSessionInput): Promise<WorkoutSession>

  /** Envía una solicitud virtual de ajuste de rutina dirigida a un entrenador. */
  requestRoutineAdjustment(
    idUser: number,
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest>
}

/**
 * Contrato unificado de acceso a datos para el módulo de cliente.
 * Combina lecturas y comandos manteniendo la segregación de interfaces (ISP).
 */
export interface ClientRepository
  extends ClientQueryRepository,
    ClientCommandRepository {}