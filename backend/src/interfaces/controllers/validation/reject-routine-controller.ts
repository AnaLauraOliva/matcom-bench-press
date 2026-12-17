import type { IRejectRoutineInputBoundary } from "../../../application/use-cases/validation/reject-routine/reject-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { RejectRoutinePresenter } from "../../presenters/validation/reject-routine-presenter.js";
import {
    rejectRoutineBodySchema,
    routineIdParamsSchema,
} from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class RejectRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly rejectRoutine: IRejectRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const body = rejectRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);
        const presenter = new RejectRoutinePresenter();
        await this.rejectRoutine.execute(
            {
                actor,
                routineId: params.data.id,
                observations: body.data.observations,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
