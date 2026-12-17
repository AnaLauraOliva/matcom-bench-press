import type { IAcceptRoutineInputBoundary } from "../../../application/use-cases/validation/accept-routine/accept-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { AcceptRoutinePresenter } from "../../presenters/validation/accept-routine-presenter.js";
import { routineIdParamsSchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class AcceptRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly acceptRoutine: IAcceptRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const presenter = new AcceptRoutinePresenter();
        await this.acceptRoutine.execute(
            { actor, routineId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
