import type { IUserActor } from '../../../domain/entities/user-actor.js';
import type { ExerciseChanges } from '../../../domain/entities/exercise.js';
import type { IFailureOutputBoundary } from '../../boundaries/failure-output-boundary.js';
import type { ExerciseResponse } from '../../models/exercise-response.js';

export interface UpdateExerciseRequest {
  readonly actor: IUserActor;
  readonly exerciseId: number;
  readonly changes: ExerciseChanges;
}

export interface UpdateExerciseResponse {
  readonly exercise: ExerciseResponse;
}

export interface UpdateExerciseInputBoundary {
  execute(request: UpdateExerciseRequest, output: UpdateExerciseOutputBoundary): Promise<void>;
}

export interface UpdateExerciseOutputBoundary extends IFailureOutputBoundary {
  presentSuccess(response: UpdateExerciseResponse): void;
}
