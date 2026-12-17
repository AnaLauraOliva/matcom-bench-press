import type { CreateExerciseInputBoundary } from '../../../application/use-cases/exercises/create-exercise/create-exercise-boundaries.js';
import type { IUserActor } from '../../../domain/entities/users/user-actor.js';
import { validationError } from '../../http/http-responses.js';
import type { IHttpRequest, IHttpResponse } from '../../http/http-types.js';
import type { SessionResolver } from '../../http/session-resolver.js';
import { CreateExercisePresenter } from '../../presenters/exercises/create-exercise-presenter.js';
import { createExerciseBodySchema } from '../../validators/exercises/exercise-schemas.js';
import { AuthenticatedController } from '../shared/authenticated-controller.js';

export class CreateExerciseController extends AuthenticatedController {
  constructor(
    sessions: SessionResolver,
    private readonly createExercise: CreateExerciseInputBoundary,
  ) {
    super(sessions);
  }

  protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
    const body = createExerciseBodySchema.safeParse(request.body);
    if (!body.success) return validationError(body.error);

    const presenter = new CreateExercisePresenter();
    await this.createExercise.execute({ actor, data: body.data }, presenter);
    return presenter.getViewModel();
  }
}
