import type { IDeleteRoutineAssignmentRequestInputBoundary } from "../../application/use-cases/delete-routine-assignment-request/delete-routine-assignment-request-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { DeleteRoutineAssignmentRequestPresenter } from "../presenters/delete-routine-assignment-request-presenter.js";
import { routineAssignmentRequestIdParamsSchema } from "../validators/routine-assignment-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class DeleteRoutineAssignmentRequestController
    extends AuthenticatedController
{
    constructor(
        sessions: SessionResolver,
        private readonly deleteRequest: IDeleteRoutineAssignmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineAssignmentRequestIdParamsSchema.safeParse(
            request.params,
        );
        if (!params.success) return validationError(params.error);

        const presenter = new DeleteRoutineAssignmentRequestPresenter();
        await this.deleteRequest.execute(
            { actor, requestId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
