import type { DuplicateRoutineGroup } from '../../../domain/entities/DuplicateRoutine'
import { findDuplicateRoutineGroups } from '../../../domain/entities/DuplicateRoutine'
import type { RoutineStructure } from '../../../domain/entities/Routine'
import type { RoutineRepository } from '../../ports/RoutineRepository'

/**
 * Localiza rutinas duplicadas a partir de los listados y estructuras reales.
 *
 * Si una rutina no tiene estructura documental se ignora: no hay base para
 * compararla con otra y el backend podría estar devolviendo datos incompletos.
 */
export class GetDuplicateRoutines {
  private readonly repository: RoutineRepository

  constructor(repository: RoutineRepository) {
    this.repository = repository
  }

  async execute(): Promise<DuplicateRoutineGroup[]> {
    const routines = await this.repository.getAll()
    const structures = new Map<number, RoutineStructure>()

    await Promise.all(
      routines.map(async (routine) => {
        try {
          structures.set(routine.id, await this.repository.getStructure(routine.id))
        } catch {
          // Una estructura ilegible no impide detectar el resto de duplicados.
        }
      }),
    )

    return findDuplicateRoutineGroups(routines, structures)
  }
}
