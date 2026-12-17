import type { IUpdateAdjustmentRequestStateInputBoundary } from "../../../application/use-cases/adjustments/update-adjustment-request-state/update-adjustment-request-state-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { UpdateAdjustmentRequestStatePresenter } from "../../presenters/adjustments/update-adjustment-request-state-presenter.js";
import {
    adjustmentRequestIdParamsSchema,
    updateAdjustmentRequestStateBodySchema,
} from "../../validators/adjustments/adjustment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class UpdateAdjustmentRequestStateController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly updateAdjustmentRequestState: IUpdateAdjustmentRequestStateInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = adjustmentRequestIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = updateAdjustmentRequestStateBodySchema.safeParse(
            request.body,
        );
        if (!body.success) return validationError(body.error);

        const presenter = new UpdateAdjustmentRequestStatePresenter();
        await this.updateAdjustmentRequestState.execute(
            {
                actor,
                requestId: params.data.id,
                state: body.data.state,
                newRoutineId: body.data.newRoutineId,
                result: body.data.result,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
