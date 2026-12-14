import type { IUpdateRoutineCreationRequestStateInputBoundary } from "../../application/use-cases/update-routine-creation-request-state/update-routine-creation-request-state-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { UpdateRoutineCreationRequestStatePresenter } from "../presenters/update-routine-creation-request-state-presenter.js";
import {
    routineCreationRequestIdParamsSchema,
    updateRoutineCreationRequestStateBodySchema,
} from "../validators/routine-creation-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class UpdateRoutineCreationRequestStateController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly updateRequest: IUpdateRoutineCreationRequestStateInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineCreationRequestIdParamsSchema.safeParse(
            request.params,
        );
        if (!params.success) return validationError(params.error);

        const body = updateRoutineCreationRequestStateBodySchema.safeParse(
            request.body ?? {},
        );
        if (!body.success) return validationError(body.error);

        const presenter = new UpdateRoutineCreationRequestStatePresenter();
        await this.updateRequest.execute(
            {
                actor,
                requestId: params.data.id,
                state: body.data.state,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
