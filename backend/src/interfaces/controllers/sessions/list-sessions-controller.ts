import type { IListSessionsInputBoundary } from "../../../application/use-cases/sessions/list-sessions/list-sessions-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListSessionsPresenter } from "../../presenters/sessions/list-sessions-presenter.js";
import { listSessionsQuerySchema } from "../../validators/sessions/session-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP para consultar el historial de sesiones de entrenamiento. */
export class ListSessionsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listSessions: IListSessionsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listSessionsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListSessionsPresenter();
        await this.listSessions.execute(
            {
                actor,
                filters: query.data,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
