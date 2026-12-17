import type { ExerciseData } from '../../../../domain/entities/exercises/exercise.js';
import type { ExerciseAccessPolicy } from '../../../../domain/policies/exercises/exercise-access-policy.js';
import type { ExerciseDataPolicy } from '../../../../domain/policies/exercises/exercise-data-policy.js';
import {
  ExerciseAlreadyExistsError,
  ExerciseForbiddenError,
  ExerciseNotFoundError,
  InvalidExerciseDataError,
  MuscleGroupNotFoundError,
} from '../../../errors/exercises/exercise-errors.js';
import type { ExerciseGateway } from '../../../gateways/exercises/exercise-gateway.js';
import { toExerciseResponse } from '../../../models/exercises/exercise-response.js';
import type { MuscleGroupChecker } from '../../../services/exercises/muscle-group-checker.js';
import type {
  UpdateExerciseInputBoundary,
  UpdateExerciseOutputBoundary,
  UpdateExerciseRequest,
} from './update-exercise-boundaries.js';

export class UpdateExerciseInteractor implements UpdateExerciseInputBoundary {
  constructor(
    private readonly exercises: ExerciseGateway,
    private readonly groupChecker: MuscleGroupChecker,
    private readonly access: ExerciseAccessPolicy,
    private readonly dataPolicy: ExerciseDataPolicy,
  ) {}

  async execute(
    { actor, exerciseId, changes }: UpdateExerciseRequest,
    output: UpdateExerciseOutputBoundary,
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

    // Lo que no se envía se conserva.
    const merged: ExerciseData = {
      name: changes.name ?? current.name,
      description: changes.description ?? current.description,
      intensity: changes.intensity ?? current.intensity,
      types: changes.types ?? current.types,
      muscleGroupIds: changes.muscleGroupIds ?? current.muscleGroupIds,
    };
    const updated = this.dataPolicy.normalize(merged);
    const problems = this.dataPolicy.validate(updated);
    if (problems.length > 0) {
      output.presentFailure(new InvalidExerciseDataError(problems));
      return;
    }

    if (changes.muscleGroupIds !== undefined) {
      const missingGroups = await this.groupChecker.findMissing(updated.muscleGroupIds);
      if (missingGroups.length > 0) {
        output.presentFailure(new MuscleGroupNotFoundError());
        return;
      }
    }

    // El nombre no puede coincidir con el de OTRO ejercicio (con el suyo propio sí).
    const sameName = await this.exercises.findByName(updated.name);
    if (sameName && sameName.id !== exerciseId) {
      output.presentFailure(new ExerciseAlreadyExistsError(updated.name));
      return;
    }

    const result = await this.exercises.update(exerciseId, updated);
    if (result.status === 'not-found') {
      output.presentFailure(new ExerciseNotFoundError());
      return;
    }
    if (result.status === 'duplicate') {
      output.presentFailure(new ExerciseAlreadyExistsError());
      return;
    }

    output.presentSuccess({ exercise: toExerciseResponse(result.exercise) });
  }
}
