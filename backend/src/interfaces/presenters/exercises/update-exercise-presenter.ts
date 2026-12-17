import type {
  UpdateExerciseOutputBoundary,
  UpdateExerciseResponse,
} from '../../../application/use-cases/exercises/update-exercise/update-exercise-boundaries.js';
import { ok } from '../../http/http-responses.js';
import {  ExerciseBasePresenter } from './exercise-base-presenter.js';

export class UpdateExercisePresenter extends  ExerciseBasePresenter implements UpdateExerciseOutputBoundary {
  presentSuccess(response: UpdateExerciseResponse): void {
    this.respond(ok({ exercise: response.exercise }));
  }
}
