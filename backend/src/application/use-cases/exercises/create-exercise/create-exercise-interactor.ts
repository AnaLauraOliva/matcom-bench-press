import type { ExerciseAccessPolicy } from '../../../../domain/policies/exercises/exercise-access-policy.js';
import type { ExerciseDataPolicy } from '../../../../domain/policies/exercises/exercise-data-policy.js';
import {
  ExerciseAlreadyExistsError,
  ExerciseForbiddenError,
  InvalidExerciseDataError,
  MuscleGroupNotFoundError,
} from '../../../errors/exercises/exercise-errors.js';
import type { ExerciseGateway } from '../../../gateways/exercises/exercise-gateway.js';
import { toExerciseResponse } from '../../../models/exercises/exercise-response.js';
import type { MuscleGroupChecker } from '../../../services/exercises/muscle-group-checker.js';
import type {
  CreateExerciseInputBoundary,
  CreateExerciseOutputBoundary,
  CreateExerciseRequest,
} from './create-exercise-boundaries.js';

export class CreateExerciseInteractor implements CreateExerciseInputBoundary {
  constructor(
    private readonly exercises: ExerciseGateway,
    private readonly groupChecker: MuscleGroupChecker,
    private readonly access: ExerciseAccessPolicy,
    private readonly dataPolicy: ExerciseDataPolicy,
  ) {}

  async execute(
    { actor, data }: CreateExerciseRequest,
    output: CreateExerciseOutputBoundary,
  ): Promise<void> {
    if (!this.access.canManage(actor.role)) {
      output.presentFailure(new ExerciseForbiddenError());
      return;
    }

    const exercise = this.dataPolicy.normalize(data);
    const problems = this.dataPolicy.validate(exercise);
    if (problems.length > 0) {
      output.presentFailure(new InvalidExerciseDataError(problems));
      return;
    }

    const missingGroups = await this.groupChecker.findMissing(exercise.muscleGroupIds);
    if (missingGroups.length > 0) {
      output.presentFailure(new MuscleGroupNotFoundError());
      return;
    }

    if (await this.exercises.findByName(exercise.name)) {
      output.presentFailure(new ExerciseAlreadyExistsError(exercise.name));
      return;
    }

    const result = await this.exercises.create({ ...exercise, creatorId: actor.idUser });
    if (result.status === 'duplicate') {
      // Otro entrenador lo creó a la vez (o la descripción ya existe).
      output.presentFailure(new ExerciseAlreadyExistsError());
      return;
    }

    output.presentSuccess({ exercise: toExerciseResponse(result.exercise) });
  }
}
