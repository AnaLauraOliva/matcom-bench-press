import type { DeleteExerciseOutputBoundary } from '../../../application/use-cases/exercises/delete-exercise/delete-exercise-boundaries.js';
import { noContent } from '../../http/http-responses.js';
import {  ExerciseBasePresenter } from './exercise-base-presenter.js';

export class DeleteExercisePresenter extends  ExerciseBasePresenter implements DeleteExerciseOutputBoundary {
  presentSuccess(): void {
    this.respond(noContent());
  }
}
