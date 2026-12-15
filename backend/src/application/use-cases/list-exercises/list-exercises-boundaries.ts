import type { IUserActor } from '../../../domain/entities/user-actor.js';
import type { IFailureOutputBoundary } from '../../boundaries/failure-output-boundary.js';
import type { ExerciseFilters } from '../../gateways/exercise-gateway.js';
import type { ExerciseResponse } from '../../models/exercise-response.js';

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
