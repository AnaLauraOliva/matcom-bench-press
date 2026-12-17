import type { IUserActor } from '../../../../domain/entities/users/user-actor.js';
import type { ExerciseData } from '../../../../domain/entities/exercises/exercise.js';
import type { IFailureOutputBoundary } from '../../../boundaries/shared/failure-output-boundary.js';
import type { ExerciseResponse } from '../../../models/exercises/exercise-response.js';

export interface CreateExerciseRequest {
  readonly actor: IUserActor;
  readonly data: ExerciseData;
}

export interface CreateExerciseResponse {
  readonly exercise: ExerciseResponse;
}

export interface CreateExerciseInputBoundary {
  execute(request: CreateExerciseRequest, output: CreateExerciseOutputBoundary): Promise<void>;
}

export interface CreateExerciseOutputBoundary extends IFailureOutputBoundary {
  presentSuccess(response: CreateExerciseResponse): void;
}
