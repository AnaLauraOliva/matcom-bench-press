import type { ExerciseAccessPolicy } from '../../../../domain/policies/exercises/exercise-access-policy.js';
import { ExerciseForbiddenError } from '../../../errors/exercises/exercise-errors.js';
import type { ExerciseGateway } from '../../../gateways/exercises/exercise-gateway.js';
import { toExerciseResponse } from '../../../models/exercises/exercise-response.js';
import type {
  ListExercisesInputBoundary,
  ListExercisesOutputBoundary,
  ListExercisesRequest,
} from './list-exercises-boundaries.js';

export class ListExercisesInteractor implements ListExercisesInputBoundary {
  constructor(
    private readonly exercises: ExerciseGateway,
    private readonly access: ExerciseAccessPolicy,
  ) {}

  async execute(
    { actor, filters, page, limit }: ListExercisesRequest,
    output: ListExercisesOutputBoundary,
  ): Promise<void> {
    if (!this.access.canView(actor.role)) {
      output.presentFailure(new ExerciseForbiddenError());
      return;
    }

    const result = await this.exercises.search(filters, { page, limit });
    output.presentSuccess({
      items: result.exercises.map(toExerciseResponse),
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    });
  }
}
