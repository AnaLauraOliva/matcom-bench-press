import type { IChangeAssignmentStateInputBoundary } from "../../../application/use-cases/assignments/change-assignment-state/change-assignment-state-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ChangeAssignmentStatePresenter } from "../../presenters/assignments/change-assignment-state-presenter.js";
import {
    assignmentParamsSchema,
    changeAssignmentStateBodySchema,
} from "../../validators/assignments/routine-assignment-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ChangeAssignmentStateController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly changeAssignmentState: IChangeAssignmentStateInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = assignmentParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = changeAssignmentStateBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new ChangeAssignmentStatePresenter();
        await this.changeAssignmentState.execute(
            {
                actor,
                routineId: params.data.id,
                clientId: params.data.clientId,
                state: body.data.state,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
