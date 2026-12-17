import type { UpdateExerciseInputBoundary } from '../../../application/use-cases/exercises/update-exercise/update-exercise-boundaries.js';
import type { IUserActor } from '../../../domain/entities/users/user-actor.js';
import { validationError } from '../../http/http-responses.js';
import type { IHttpRequest, IHttpResponse } from '../../http/http-types.js';
import type { SessionResolver } from '../../http/session-resolver.js';
import { UpdateExercisePresenter } from '../../presenters/exercises/update-exercise-presenter.js';
import { exerciseIdParamsSchema, updateExerciseBodySchema } from '../../validators/exercises/exercise-schemas.js';
import { AuthenticatedController } from '../shared/authenticated-controller.js';

export class UpdateExerciseController extends AuthenticatedController {
  constructor(
    sessions: SessionResolver,
    private readonly updateExercise: UpdateExerciseInputBoundary,
  ) {
    super(sessions);
  }

  protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
    const params = exerciseIdParamsSchema.safeParse(request.params);
    if (!params.success) return validationError(params.error);
    const body = updateExerciseBodySchema.safeParse(request.body);
    if (!body.success) return validationError(body.error);

    const presenter = new UpdateExercisePresenter();
    await this.updateExercise.execute(
      { actor, exerciseId: params.data.id, changes: body.data },
      presenter,
    );
    return presenter.getViewModel();
  }
}
