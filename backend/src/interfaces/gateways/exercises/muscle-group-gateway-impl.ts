import type { MuscleGroupGateway } from '../../../application/gateways/exercises/muscle-group-gateway.js';
import type { MuscleGroup } from '../../../domain/entities/exercises/muscle-group.js';
import type { MuscleGroupDataSource } from '../../data-sources/exercises/muscle-group-data-source.js';

export class MuscleGroupGatewayImpl implements MuscleGroupGateway {
  constructor(private readonly dataSource: MuscleGroupDataSource) {}

  async findAll(): Promise<readonly MuscleGroup[]> {
    const records = await this.dataSource.findAll();
    return records.map((record) => ({ id: record.id, name: record.name }));
  }

  async findByIds(ids: readonly number[]): Promise<readonly MuscleGroup[]> {
    const records = await this.dataSource.findByIds(ids);
    return records.map((record) => ({ id: record.id, name: record.name }));
  }
}
