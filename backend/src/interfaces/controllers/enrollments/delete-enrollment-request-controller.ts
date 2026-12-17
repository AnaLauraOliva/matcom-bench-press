import type { IDeleteEnrollmentRequestInputBoundary } from "../../../application/use-cases/enrollments/delete-enrollment-request/delete-enrollment-request-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { DeleteEnrollmentRequestPresenter } from "../../presenters/enrollments/delete-enrollment-request-presenter.js";
import { enrollmentRequestIdParamsSchema } from "../../validators/enrollments/enrollment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class DeleteEnrollmentRequestController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly deleteRequest: IDeleteEnrollmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = enrollmentRequestIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const presenter = new DeleteEnrollmentRequestPresenter();
        await this.deleteRequest.execute(
            { actor, requestId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
