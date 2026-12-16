import type { MuscleGroup } from '../../domain/entities/Exercise'
import type { ProgramEnrollmentRequest } from '../../domain/entities/ClientProfile'
import type {
  AdminEnrollClientInput,
  CreateProgramInput,
  SetTrainerProgramPermissionsInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../domain/entities/TrainingProgram'

/** Contrato de acceso y gestión del catálogo de programas de entrenamiento. */
export interface ProgramRepository {
  /**
   * Devuelve los programas con los permisos del entrenador indicado.
   * Sin `trainerId`, los permisos quedan en falso.
   */
  getAll(trainerId?: number): Promise<TrainingProgramSummary[]>

  /** Grupos musculares que el ciclo del programa debe cubrir. */
  getMuscleGroups(programId: number): Promise<MuscleGroup[]>

  /** Crea un nuevo programa de entrenamiento (POST /api/programs). */
  createProgram(input: CreateProgramInput): Promise<TrainingProgramSummary>

  /** Modifica un programa de entrenamiento o su estado activo (PATCH /api/programs/:id). */
  updateProgram(
    programId: number,
    input: UpdateProgramInput,
  ): Promise<TrainingProgramSummary>

  /** Establece los permisos de un entrenador en un programa (PATCH /api/programs/:id/trainers/:trainerId). */
  setTrainerPermissions(input: SetTrainerProgramPermissionsInput): Promise<void>

  /** Inscribe o actualiza directamente la inscripción de un cliente (POST /api/programs/:id/clients). */
  enrollClient(input: AdminEnrollClientInput): Promise<void>

  /** Lista las solicitudes de inscripción pendientes en el gimnasio (GET /api/request/training_program). */
  getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]>

  /** Rechaza o cancela una solicitud de inscripción (DELETE /api/request/training_program/:id). */
  rejectEnrollmentRequest(requestId: number): Promise<void>
}