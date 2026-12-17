import type {
  ListMuscleGroupsOutputBoundary,
  ListMuscleGroupsResponse,
} from '../../../application/use-cases/exercises/list-muscle-groups/list-muscle-groups-boundaries.js';
import { ok } from '../../http/http-responses.js';
import {  ExerciseBasePresenter } from './exercise-base-presenter.js';

export class ListMuscleGroupsPresenter extends  ExerciseBasePresenter implements ListMuscleGroupsOutputBoundary {
  presentSuccess(response: ListMuscleGroupsResponse): void {
    this.respond(ok({ muscleGroups: response.muscleGroups }));
  }
}
