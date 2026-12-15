import type { DeleteRoutineInputBoundary } from "../../application/use-cases/delete-routine/delete-routine-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { DeleteRoutinePresenter } from "../presenters/delete-routine-presenter.js";
import { routineIdParamsSchema } from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class DeleteRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly deleteRoutine: DeleteRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const presenter = new DeleteRoutinePresenter();
        await this.deleteRoutine.execute(
            { actor, routineId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
