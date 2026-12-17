import type { ICreateAdjustmentRequestInputBoundary } from "../../../application/use-cases/adjustments/create-adjustment-request/create-adjustment-request-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { CreateAdjustmentRequestPresenter } from "../../presenters/adjustments/create-adjustment-request-presenter.js";
import { createAdjustmentRequestBodySchema } from "../../validators/adjustments/adjustment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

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
