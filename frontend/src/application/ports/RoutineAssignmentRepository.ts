import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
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
 * El adaptador HTTP se implementará cuando el backend exponga los endpoints de
 * clientes en espera y de asignación; hasta entonces existe un mock.
 */
export interface RoutineAssignmentRepository {
  getPending(): Promise<PendingClientAssignment[]>
  getEnrollments(): Promise<ClientProgramEnrollment[]>
  assign(input: AssignRoutineInput): Promise<void>
}
