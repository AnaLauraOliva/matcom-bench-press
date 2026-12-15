import type { ICreateEnrollmentRequestInputBoundary } from "../../application/use-cases/create-enrollment-request/create-enrollment-request-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { CreateEnrollmentRequestPresenter } from "../presenters/create-enrollment-request-presenter.js";
import { createEnrollmentRequestBodySchema } from "../validators/enrollment-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class CreateEnrollmentRequestController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createRequest: ICreateEnrollmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = createEnrollmentRequestBodySchema.safeParse(
            request.body ?? {},
        );
        if (!body.success) return validationError(body.error);

        const presenter = new CreateEnrollmentRequestPresenter();
        await this.createRequest.execute(
            {
                actor,
                clientId: body.data.clientId,
                programId: body.data.programId,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
