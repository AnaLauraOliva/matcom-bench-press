import type { IListRoutineCreationRequestsInputBoundary } from "../../../application/use-cases/routine-creation-requests/list-routine-creation-requests/list-routine-creation-requests-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListRoutineCreationRequestsPresenter } from "../../presenters/routine-creation-requests/list-routine-creation-requests-presenter.js";
import { listRoutineCreationRequestsQuerySchema } from "../../validators/routine-creation-requests/routine-creation-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListRoutineCreationRequestsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listRequests: IListRoutineCreationRequestsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listRoutineCreationRequestsQuerySchema.safeParse(
            request.query,
        );
        if (!query.success) return validationError(query.error);

        const presenter = new ListRoutineCreationRequestsPresenter();
        await this.listRequests.execute({ actor, ...query.data }, presenter);
        return presenter.getViewModel();
    }
}
