import type { IUserActor } from '../../../domain/entities/user-actor.js';
import type { IFailureOutputBoundary } from '../../boundaries/failure-output-boundary.js';
import type { MuscleGroupResponse } from '../../models/muscle-group-response.js';

export interface ListMuscleGroupsRequest {
  readonly actor: IUserActor;
}

export interface ListMuscleGroupsResponse {
  readonly muscleGroups: readonly MuscleGroupResponse[];
}

export interface ListMuscleGroupsInputBoundary {
  execute(request: ListMuscleGroupsRequest, output: ListMuscleGroupsOutputBoundary): Promise<void>;
}

export interface ListMuscleGroupsOutputBoundary extends IFailureOutputBoundary {
  presentSuccess(response: ListMuscleGroupsResponse): void;
}
