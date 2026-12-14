import type { RoutineAssignmentRequest } from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'

/** Obtiene las solicitudes pendientes de asignar una rutina concreta. */
export class GetRoutineAssignmentRequests {
  private readonly repository: RoutineAssignmentRepository

  constructor(repository: RoutineAssignmentRepository) {
    this.repository = repository
  }

  execute(): Promise<RoutineAssignmentRequest[]> {
    return this.repository.getRequests()
  }
}
