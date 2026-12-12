import type { IGetSessionInputBoundary } from "../../application/use-cases/get-session/get-session-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { GetSessionPresenter } from "../presenters/get-session-presenter.js";
import { sessionIdParamsSchema } from "../validators/session-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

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
