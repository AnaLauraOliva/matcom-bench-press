import type {
  CreateExerciseOutputBoundary,
  CreateExerciseResponse,
} from '../../../application/use-cases/exercises/create-exercise/create-exercise-boundaries.js';
import { created } from '../../http/http-responses.js';
import { ExerciseBasePresenter  } from './exercise-base-presenter.js';

export class CreateExercisePresenter extends  ExerciseBasePresenter implements CreateExerciseOutputBoundary {
  presentSuccess(response: CreateExerciseResponse): void {
    this.respond(created({ exercise: response.exercise }));
  }
}
