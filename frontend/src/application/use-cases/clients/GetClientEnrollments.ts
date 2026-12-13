import type { ClientProgramEnrollment } from '../../../domain/entities/ClientAssignment'
import type { RoutineAssignmentRepository } from '../../ports/RoutineAssignmentRepository'

/** Obtiene las inscripciones de clientes en los programas, con su rutina si existe. */
export class GetClientEnrollments {
  private readonly repository: RoutineAssignmentRepository

  constructor(repository: RoutineAssignmentRepository) {
    this.repository = repository
  }

  execute(): Promise<ClientProgramEnrollment[]> {
    return this.repository.getEnrollments()
  }
}
