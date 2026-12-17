import type { IUserActor } from '../../../../domain/entities/users/user-actor.js';
import type { IFailureOutputBoundary } from '../../../boundaries/shared/failure-output-boundary.js';
import type { ExerciseFilters } from '../../../gateways/exercises/exercise-gateway.js';
import type { ExerciseResponse } from '../../../models/exercises/exercise-response.js';

export interface ListExercisesRequest {
  readonly actor: IUserActor;
  readonly filters: ExerciseFilters;
  readonly page: number;
  readonly limit: number;
}

export interface ListExercisesResponse {
  readonly items: readonly ExerciseResponse[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface ListExercisesInputBoundary {
  execute(request: ListExercisesRequest, output: ListExercisesOutputBoundary): Promise<void>;
}

export interface ListExercisesOutputBoundary extends IFailureOutputBoundary {
  presentSuccess(response: ListExercisesResponse): void;
}
