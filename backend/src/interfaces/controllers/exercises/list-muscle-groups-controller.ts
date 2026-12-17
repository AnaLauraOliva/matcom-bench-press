import type { ListMuscleGroupsInputBoundary } from '../../../application/use-cases/exercises/list-muscle-groups/list-muscle-groups-boundaries.js';
import type { IUserActor } from '../../../domain/entities/users/user-actor.js';
import type { IHttpRequest, IHttpResponse } from '../../http/http-types.js';
import type { SessionResolver } from '../../http/session-resolver.js';
import { ListMuscleGroupsPresenter } from '../../presenters/exercises/list-muscle-groups-presenter.js';
import { AuthenticatedController } from '../shared/authenticated-controller.js';

export class ListMuscleGroupsController extends AuthenticatedController {
  constructor(
    sessions: SessionResolver,
    private readonly listMuscleGroups: ListMuscleGroupsInputBoundary,
  ) {
    super(sessions);
  }

  protected async run(actor: IUserActor, _request: IHttpRequest): Promise<IHttpResponse> {
    const presenter = new ListMuscleGroupsPresenter();
    await this.listMuscleGroups.execute({ actor }, presenter);
    return presenter.getViewModel();
  }
}
