import type { MuscleGroupGateway } from '../../gateways/exercises/muscle-group-gateway.js';

// Lógica compartida por crear y editar: comprobar que los grupos musculares existen.
export class MuscleGroupChecker {
  constructor(private readonly groups: MuscleGroupGateway) {}

  // Devuelve los ids que NO existen (lista vacía si todos existen).
  async findMissing(ids: readonly number[]): Promise<number[]> {
    const found = new Set((await this.groups.findByIds(ids)).map((group) => group.id));
    return ids.filter((id) => !found.has(id));
  }
}
