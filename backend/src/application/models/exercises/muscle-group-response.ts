import type { MuscleGroup } from '../../../domain/entities/exercises/muscle-group.js';

export interface MuscleGroupResponse {
  readonly id: number;
  readonly name: string;
}

export function toMuscleGroupResponse(group: MuscleGroup): MuscleGroupResponse {
  return { id: group.id, name: group.name };
}
