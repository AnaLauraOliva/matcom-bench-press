import type { ListExercisesInputBoundary } from '../../../application/use-cases/exercises/list-exercises/list-exercises-boundaries.js';
import type { IUserActor } from '../../../domain/entities/users/user-actor.js';
import { validationError } from '../../http/http-responses.js';
import type { IHttpRequest, IHttpResponse } from '../../http/http-types.js';
import type { SessionResolver } from '../../http/session-resolver.js';
import { ListExercisesPresenter } from '../../presenters/exercises/list-exercises-presenter.js';
import { listExercisesQuerySchema } from '../../validators/exercises/exercise-schemas.js';
import { AuthenticatedController } from '../shared/authenticated-controller.js';

export class ListExercisesController extends AuthenticatedController {
  constructor(
    sessions: SessionResolver,
    private readonly listExercises: ListExercisesInputBoundary,
  ) {
    super(sessions);
  }

  protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
    const query = listExercisesQuerySchema.safeParse(request.query);
    if (!query.success) return validationError(query.error);

    const { page, limit, ...filters } = query.data;
    const presenter = new ListExercisesPresenter();
    await this.listExercises.execute({ actor, filters, page, limit }, presenter);
    return presenter.getViewModel();
  }
}
