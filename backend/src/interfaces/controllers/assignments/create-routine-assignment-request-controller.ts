import type { ICreateRoutineAssignmentRequestInputBoundary } from "../../../application/use-cases/assignments/create-routine-assignment-request/create-routine-assignment-request-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { CreateRoutineAssignmentRequestPresenter } from "../../presenters/assignments/create-routine-assignment-request-presenter.js";
import { createRoutineAssignmentRequestBodySchema } from "../../validators/assignments/routine-assignment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class CreateRoutineAssignmentRequestController
    extends AuthenticatedController
{
    constructor(
        sessions: SessionResolver,
        private readonly createRequest: ICreateRoutineAssignmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = createRoutineAssignmentRequestBodySchema.safeParse(
            request.body ?? {},
        );
        if (!body.success) return validationError(body.error);

        const presenter = new CreateRoutineAssignmentRequestPresenter();
        await this.createRequest.execute(
            {
                actor,
                clientId: body.data.clientId,
                routineId: body.data.routineId,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
