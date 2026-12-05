import type { ExerciseAccessPolicy } from '../../../domain/policies/exercise-access-policy.js';
import { ExerciseForbiddenError } from '../../errors/exercise-errors.js';
import type { MuscleGroupGateway } from '../../gateways/muscle-group-gateway.js';
import { toMuscleGroupResponse } from '../../models/muscle-group-response.js';
import type {
  ListMuscleGroupsInputBoundary,
  ListMuscleGroupsOutputBoundary,
  ListMuscleGroupsRequest,
} from './list-muscle-groups-boundaries.js';

export class ListMuscleGroupsInteractor implements ListMuscleGroupsInputBoundary {
  constructor(
    private readonly groups: MuscleGroupGateway,
    private readonly access: ExerciseAccessPolicy,
  ) {}

  async execute(
    { actor }: ListMuscleGroupsRequest,
    output: ListMuscleGroupsOutputBoundary,
  ): Promise<void> {
    if (!this.access.canView(actor.role)) {
      output.presentFailure(new ExerciseForbiddenError());
      return;
    }

    const groups = await this.groups.findAll();
    output.presentSuccess({ muscleGroups: groups.map(toMuscleGroupResponse) });
  }
}
