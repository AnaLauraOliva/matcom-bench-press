import type { IAssignRoutineInputBoundary } from "../../application/use-cases/assign-routine/assign-routine-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { AssignRoutinePresenter } from "../presenters/assign-routine-presenter.js";
import { assignRoutineBodySchema } from "../validators/routine-assignment-schemas.js";
import { routineIdParamsSchema } from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class AssignRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly assignRoutine: IAssignRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = assignRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new AssignRoutinePresenter();
        await this.assignRoutine.execute(
            {
                actor,
                routineId: params.data.id,
                clientId: body.data.clientId,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
