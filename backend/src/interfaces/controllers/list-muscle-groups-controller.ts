import type { ListMuscleGroupsInputBoundary } from '../../application/use-cases/list-muscle-groups/list-muscle-groups-boundaries.js';
import type { IUserActor } from '../../domain/entities/user-actor.js';
import type { IHttpRequest, IHttpResponse } from '../http/http-types.js';
import type { SessionResolver } from '../http/session-resolver.js';
import { ListMuscleGroupsPresenter } from '../presenters/list-muscle-groups-presenter.js';
import { AuthenticatedController } from './authenticated-controller.js';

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
