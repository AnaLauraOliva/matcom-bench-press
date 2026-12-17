import type { IListEnrollmentRequestsInputBoundary } from "../../../application/use-cases/enrollments/list-enrollment-requests/list-enrollment-requests-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListEnrollmentRequestsPresenter } from "../../presenters/enrollments/list-enrollment-requests-presenter.js";
import { listEnrollmentRequestsQuerySchema } from "../../validators/enrollments/enrollment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListEnrollmentRequestsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listRequests: IListEnrollmentRequestsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listEnrollmentRequestsQuerySchema.safeParse(
            request.query,
        );
        if (!query.success) return validationError(query.error);

        const presenter = new ListEnrollmentRequestsPresenter();
        await this.listRequests.execute(
            { actor, ...query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
