import type { IGetSessionInputBoundary } from "../../../application/use-cases/sessions/get-session/get-session-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetSessionPresenter } from "../../presenters/sessions/get-session-presenter.js";
import { sessionIdParamsSchema } from "../../validators/sessions/session-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP para obtener el detalle de una sesión de entrenamiento. */
export class GetSessionController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getSession: IGetSessionInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = sessionIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const presenter = new GetSessionPresenter();
        await this.getSession.execute(
            {
                actor,
                sessionId: params.data.id,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
