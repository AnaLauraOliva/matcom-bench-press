import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../domain/entities/ClientAssignment'

/** Datos necesarios para asignar una rutina a un cliente dentro de un programa. */
export type AssignRoutineInput = {
  clientId: number
  routineId: number
  programId: number
}

/**
 * Contrato de las asignaciones de rutinas a clientes.
 *
 * Lo implementan un adaptador HTTP y un mock para desarrollo sin backend.
 */
export interface RoutineAssignmentRepository {
  getPending(): Promise<PendingClientAssignment[]>
  getEnrollments(): Promise<ClientProgramEnrollment[]>
  getRequests(): Promise<RoutineAssignmentRequest[]>
  assign(input: AssignRoutineInput): Promise<void>
  rejectRequest(requestId: number): Promise<void>
}
