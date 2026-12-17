import type { ICreateRoutineCreationRequestInputBoundary } from "../../../application/use-cases/routine-creation-requests/create-routine-creation-request/create-routine-creation-request-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { CreateRoutineCreationRequestPresenter } from "../../presenters/routine-creation-requests/create-routine-creation-request-presenter.js";
import { createRoutineCreationRequestBodySchema } from "../../validators/routine-creation-requests/routine-creation-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class CreateRoutineCreationRequestController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createRequest: ICreateRoutineCreationRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = createRoutineCreationRequestBodySchema.safeParse(
            request.body ?? {},
        );
        if (!body.success) return validationError(body.error);

        const presenter = new CreateRoutineCreationRequestPresenter();
        await this.createRequest.execute(
            {
                actor,
                message: body.data.message,
                programIds: body.data.programIds,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
