import type {
  MuscleGroupDataSource,
  MuscleGroupRecord,
} from '../../../../interfaces/data-sources/exercises/muscle-group-data-source.js';
import type { PrismaClient } from '../prisma-client.js';

export class PrismaMuscleGroupDataSource implements MuscleGroupDataSource {
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(): Promise<MuscleGroupRecord[]> {
    const rows = await this.prisma.muscleGroup.findMany({
      select: { idGroup: true, name: true },
      // Orden alfabético por nombre; el id desempata para que sea determinista.
      orderBy: [{ name: 'asc' }, { idGroup: 'asc' }],
    });
    return rows.map((row) => ({ id: row.idGroup, name: row.name }));
  }

  async findByIds(ids: readonly number[]): Promise<MuscleGroupRecord[]> {
    const rows = await this.prisma.muscleGroup.findMany({
      where: { idGroup: { in: [...ids] } },
      select: { idGroup: true, name: true },
    });
    return rows.map((row) => ({ id: row.idGroup, name: row.name }));
  }
}
