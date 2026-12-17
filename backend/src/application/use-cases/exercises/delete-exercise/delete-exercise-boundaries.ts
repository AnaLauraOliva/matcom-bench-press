import type { IUserActor } from '../../../../domain/entities/users/user-actor.js';
import type { IFailureOutputBoundary } from '../../../boundaries/shared/failure-output-boundary.js';

export interface DeleteExerciseRequest {
  readonly actor: IUserActor;
  readonly exerciseId: number;
}

export interface DeleteExerciseInputBoundary {
  execute(request: DeleteExerciseRequest, output: DeleteExerciseOutputBoundary): Promise<void>;
}

export interface DeleteExerciseOutputBoundary extends IFailureOutputBoundary {
  presentSuccess(): void;
}
