import type { DeleteExerciseInputBoundary } from '../../application/use-cases/delete-exercise/delete-exercise-boundaries.js';
import type { IUserActor } from '../../domain/entities/user-actor.js';
import { validationError } from '../http/http-responses.js';
import type { IHttpRequest, IHttpResponse } from '../http/http-types.js';
import type { SessionResolver } from '../http/session-resolver.js';
import { DeleteExercisePresenter } from '../presenters/delete-exercise-presenter.js';
import { exerciseIdParamsSchema } from '../validators/exercise-schemas.js';
import { AuthenticatedController } from './authenticated-controller.js';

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
