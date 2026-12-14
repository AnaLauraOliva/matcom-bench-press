import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'

/** Rechaza o cancela una solicitud pendiente de asignación de rutina. */
export class RejectRoutineAssignmentRequest {
  private readonly repository: RoutineAssignmentRepository

  constructor(repository: RoutineAssignmentRepository) {
    this.repository = repository
  }

  execute(requestId: number): Promise<void> {
    return this.repository.rejectRequest(requestId)
  }
}
