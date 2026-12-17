import type { MuscleGroup } from '../../../domain/entities/exercises/muscle-group.js';

export interface MuscleGroupGateway {
  findAll(): Promise<readonly MuscleGroup[]>;
  findByIds(ids: readonly number[]): Promise<readonly MuscleGroup[]>;
}
