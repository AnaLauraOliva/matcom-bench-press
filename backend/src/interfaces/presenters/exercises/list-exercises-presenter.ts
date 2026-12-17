import type {
  ListExercisesOutputBoundary,
  ListExercisesResponse,
} from '../../../application/use-cases/exercises/list-exercises/list-exercises-boundaries.js';
import { ok } from '../../http/http-responses.js';
import {  ExerciseBasePresenter } from './exercise-base-presenter.js';

export class ListExercisesPresenter extends  ExerciseBasePresenter implements ListExercisesOutputBoundary {
  presentSuccess(response: ListExercisesResponse): void {
    this.respond(
      ok({
        items: response.items,
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages,
      }),
    );
  }
}
