import type { IGetAdjustmentRequestInputBoundary } from "../../../application/use-cases/adjustments/get-adjustment-request/get-adjustment-request-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetAdjustmentRequestPresenter } from "../../presenters/adjustments/get-adjustment-request-presenter.js";
import { adjustmentRequestIdParamsSchema } from "../../validators/adjustments/adjustment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class GetAdjustmentRequestController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getAdjustmentRequest: IGetAdjustmentRequestInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = adjustmentRequestIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const presenter = new GetAdjustmentRequestPresenter();
        await this.getAdjustmentRequest.execute(
            { actor, requestId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
