import type { ICreateAdjustmentRequestInputBoundary } from "../../application/use-cases/create-adjustment-request/create-adjustment-request-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { CreateAdjustmentRequestPresenter } from "../presenters/create-adjustment-request-presenter.js";
import { createAdjustmentRequestBodySchema } from "../validators/adjustment-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class CreateAdjustmentRequestController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createAdjustmentRequest: ICreateAdjustmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = createAdjustmentRequestBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new CreateAdjustmentRequestPresenter();
        await this.createAdjustmentRequest.execute(
            {
                actor,
                routineId: body.data.routineId,
                trainerId: body.data.trainerId,
                reason: body.data.reason,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
