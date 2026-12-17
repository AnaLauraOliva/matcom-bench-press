import type { IChangeEnrollmentStateInputBoundary } from "../../../application/use-cases/enrollments/change-enrollment-state/change-enrollment-state-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ChangeEnrollmentStatePresenter } from "../../presenters/enrollments/change-enrollment-state-presenter.js";
import { clientProgramParamsSchema, changeEnrollmentStateBodySchema } from "../../validators/clients/client-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

// Controlador HTTP del caso de uso ChangeEnrollmentState
export class ChangeEnrollmentStateController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly changeEnrollmentState: IChangeEnrollmentStateInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const params = clientProgramParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const body = changeEnrollmentStateBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);
        const presenter = new ChangeEnrollmentStatePresenter();
        await this.changeEnrollmentState.execute(
            { actor, clientId: params.data.id, programId: params.data.programId, state: body.data.state },
            presenter,
        );
        return presenter.getViewModel();
    }
}
