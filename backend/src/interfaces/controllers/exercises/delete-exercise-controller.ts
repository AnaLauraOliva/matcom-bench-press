import type { DeleteExerciseInputBoundary } from '../../../application/use-cases/exercises/delete-exercise/delete-exercise-boundaries.js';
import type { IUserActor } from '../../../domain/entities/users/user-actor.js';
import { validationError } from '../../http/http-responses.js';
import type { IHttpRequest, IHttpResponse } from '../../http/http-types.js';
import type { SessionResolver } from '../../http/session-resolver.js';
import { DeleteExercisePresenter } from '../../presenters/exercises/delete-exercise-presenter.js';
import { exerciseIdParamsSchema } from '../../validators/exercises/exercise-schemas.js';
import { AuthenticatedController } from '../shared/authenticated-controller.js';

export class DeleteExerciseController extends AuthenticatedController {
  constructor(
    sessions: SessionResolver,
    private readonly deleteExercise: DeleteExerciseInputBoundary,
  ) {
    super(sessions);
  }

  protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
    const params = exerciseIdParamsSchema.safeParse(request.params);
    if (!params.success) return validationError(params.error);

    const presenter = new DeleteExercisePresenter();
    await this.deleteExercise.execute({ actor, exerciseId: params.data.id }, presenter);
    return presenter.getViewModel();
  }
}
