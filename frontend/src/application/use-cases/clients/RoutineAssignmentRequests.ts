import type {
  AvailableProgramRoutine,
  ClientRoutineAssignmentRequest,
} from '../../../domain/entities/ClientTraining'
import type {
  ClientCommandRepository,
  ClientQueryRepository,
} from '../../ports/ClientRepository'

/** Obtiene rutinas aprobadas de un programa aún no asignadas al cliente. */
export class GetAvailableProgramRoutines {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  execute(programId: number): Promise<AvailableProgramRoutine[]> {
    if (!Number.isInteger(programId) || programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }
    return this.repository.getAvailableRoutinesForProgram(programId)
  }
}

/** Lista las solicitudes pendientes de asignación de rutinas del cliente. */
export class GetRoutineAssignmentRequests {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  execute(): Promise<ClientRoutineAssignmentRequest[]> {
    return this.repository.getRoutineAssignmentRequests()
  }
}

/** Envía una solicitud pendiente de asignación de rutina (`POST /api/request/routine_assignment`). */
export class RequestRoutineAssignment {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  execute(
    clientId: number,
    routineId: number,
  ): Promise<ClientRoutineAssignmentRequest> {
    if (!Number.isInteger(clientId) || clientId <= 0) {
      return Promise.reject(new Error('Identificador de cliente no válido.'))
    }
    if (!Number.isInteger(routineId) || routineId <= 0) {
      return Promise.reject(new Error('Identificador de rutina no válido.'))
    }
    return this.repository.requestRoutineAssignment(clientId, routineId)
  }
}

/** Cancela una solicitud pendiente de asignación de rutina. */
export class CancelRoutineAssignmentRequest {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  execute(requestId: number): Promise<void> {
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return Promise.reject(new Error('Identificador de solicitud no válido.'))
    }
    return this.repository.cancelRoutineAssignmentRequest(requestId)
  }
}