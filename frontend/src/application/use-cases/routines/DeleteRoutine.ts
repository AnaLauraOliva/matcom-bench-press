import type { RoutineRepository } from '../../ports/RoutineRepository'

/**
 * Elimina una rutina llamando al repositorio.
 *
 * El backend decide si borra físicamente (rutinas pendientes o rechazadas) o
 * marca con baja lógica (`is_deleted`) las aprobadas, y responde 409 si hay
 * asignaciones activas.
 */
export class DeleteRoutine {
  private readonly repository: RoutineRepository

  constructor(repository: RoutineRepository) {
    this.repository = repository
  }

  async execute(routineId: number): Promise<void> {
    await this.repository.delete(routineId)
  }
}
