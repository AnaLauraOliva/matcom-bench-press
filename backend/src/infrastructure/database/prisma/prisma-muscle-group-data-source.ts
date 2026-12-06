import type {
  MuscleGroupDataSource,
  MuscleGroupRecord,
} from '../../../interfaces/data-sources/muscle-group-data-source.js';
import type { PrismaClient } from './prisma-client.js';

export class PrismaMuscleGroupDataSource implements MuscleGroupDataSource {
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(): Promise<MuscleGroupRecord[]> {
    const rows = await this.prisma.muscleGroup.findMany({
      select: { idGroup: true, name: true },
      orderBy: { name: 'asc' },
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
