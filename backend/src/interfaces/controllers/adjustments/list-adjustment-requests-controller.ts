import type { IListAdjustmentRequestsInputBoundary } from "../../../application/use-cases/adjustments/list-adjustment-requests/list-adjustment-requests-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListAdjustmentRequestsPresenter } from "../../presenters/adjustments/list-adjustment-requests-presenter.js";
import { listAdjustmentRequestsQuerySchema } from "../../validators/adjustments/adjustment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListAdjustmentRequestsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listAdjustmentRequests: IListAdjustmentRequestsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listAdjustmentRequestsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListAdjustmentRequestsPresenter();
        await this.listAdjustmentRequests.execute(
            { actor, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
