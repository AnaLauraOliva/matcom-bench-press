import type { IListRequestableRoutinesInputBoundary } from "../../../application/use-cases/assignments/list-requestable-routines/list-requestable-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListRequestableRoutinesPresenter } from "../../presenters/assignments/list-requestable-routines-presenter.js";
import { requestableRoutinesQuerySchema } from "../../validators/assignments/routine-assignment-request-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

// Controlador HTTP del caso de uso ListRequestableRoutines
export class ListRequestableRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listRequestableRoutines: IListRequestableRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = requestableRoutinesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListRequestableRoutinesPresenter();
        await this.listRequestableRoutines.execute(
            { actor, clientId: query.data.clientId },
            presenter,
        );
        return presenter.getViewModel();
    }
}
