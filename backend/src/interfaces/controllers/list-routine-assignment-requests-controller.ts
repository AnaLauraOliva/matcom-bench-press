import type { IListRoutineAssignmentRequestsInputBoundary } from "../../application/use-cases/list-routine-assignment-requests/list-routine-assignment-requests-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListRoutineAssignmentRequestsPresenter } from "../presenters/list-routine-assignment-requests-presenter.js";
import { listRoutineAssignmentRequestsQuerySchema } from "../validators/routine-assignment-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class ListRoutineAssignmentRequestsController
    extends AuthenticatedController
{
    constructor(
        sessions: SessionResolver,
        private readonly listRequests: IListRoutineAssignmentRequestsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listRoutineAssignmentRequestsQuerySchema.safeParse(
            request.query,
        );
        if (!query.success) return validationError(query.error);

        const presenter = new ListRoutineAssignmentRequestsPresenter();
        await this.listRequests.execute(
            { actor, date: query.data.date },
            presenter,
        );
        return presenter.getViewModel();
    }
}
