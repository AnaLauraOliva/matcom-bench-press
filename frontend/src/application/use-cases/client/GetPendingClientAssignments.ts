import type { PendingClientAssignment } from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'

/** Obtiene las parejas cliente-programa que esperan una rutina. */
export class GetPendingClientAssignments {
  private readonly repository: RoutineAssignmentRepository

  constructor(repository: RoutineAssignmentRepository) {
    this.repository = repository
  }

  execute(): Promise<PendingClientAssignment[]> {
    return this.repository.getPending()
  }
}
