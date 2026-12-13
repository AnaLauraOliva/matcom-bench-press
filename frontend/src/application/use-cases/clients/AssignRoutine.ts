import type {
  AssignRoutineInput,
  RoutineAssignmentRepository,
} from '../../ports/RoutineAssignmentRepository'

/** Asigna una rutina aprobada a un cliente inscrito en un programa. */
export class AssignRoutine {
  private readonly repository: RoutineAssignmentRepository

  constructor(repository: RoutineAssignmentRepository) {
    this.repository = repository
  }

  execute(input: AssignRoutineInput): Promise<void> {
    return this.repository.assign(input)
  }
}
