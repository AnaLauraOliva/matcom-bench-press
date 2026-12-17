import type { IAssignRoutineInputBoundary } from "../../../application/use-cases/assignments/assign-routine/assign-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { AssignRoutinePresenter } from "../../presenters/assignments/assign-routine-presenter.js";
import { assignRoutineBodySchema } from "../../validators/assignments/routine-assignment-schemas.js";
import { routineIdParamsSchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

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
