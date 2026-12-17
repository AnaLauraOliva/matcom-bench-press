import type { ExerciseAccessPolicy } from '../../../../domain/policies/exercises/exercise-access-policy.js';
import {
  ExerciseForbiddenError,
  ExerciseInUseError,
  ExerciseNotFoundError,
} from '../../../errors/exercises/exercise-errors.js';
import type { ExerciseGateway } from '../../../gateways/exercises/exercise-gateway.js';
import type {
  DeleteExerciseInputBoundary,
  DeleteExerciseOutputBoundary,
  DeleteExerciseRequest,
} from './delete-exercise-boundaries.js';

export class DeleteExerciseInteractor implements DeleteExerciseInputBoundary {
  constructor(
    private readonly exercises: ExerciseGateway,
    private readonly access: ExerciseAccessPolicy,
  ) {}

  async execute(
    { actor, exerciseId }: DeleteExerciseRequest,
    output: DeleteExerciseOutputBoundary,
  ): Promise<void> {
    if (!this.access.canManage(actor.role)) {
      output.presentFailure(new ExerciseForbiddenError());
      return;
    }

    const current = await this.exercises.findById(exerciseId);
    if (!current) {
      output.presentFailure(new ExerciseNotFoundError());
      return;
    }

    if (!this.access.canModify(actor, current.creatorId)) {
      output.presentFailure(new ExerciseForbiddenError());
      return;
    }

    const result = await this.exercises.delete(exerciseId);
    if (result === 'not-found') {
      output.presentFailure(new ExerciseNotFoundError());
      return;
    }
    if (result === 'in-use') {
      output.presentFailure(new ExerciseInUseError());
      return;
    }

    output.presentSuccess();
  }
}
