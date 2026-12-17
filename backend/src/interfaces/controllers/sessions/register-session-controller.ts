import type { IRegisterSessionInputBoundary } from "../../../application/use-cases/sessions/register-session/register-session-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { RegisterSessionPresenter } from "../../presenters/sessions/register-session-presenter.js";
import { registerSessionBodySchema } from "../../validators/sessions/session-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP para registrar una sesión de entrenamiento. */
export class RegisterSessionController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly registerSession: IRegisterSessionInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = registerSessionBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new RegisterSessionPresenter();
        await this.registerSession.execute(
            {
                actor,
                routineId: body.data.routineId,
                date: body.data.date,
                durationMinutes: body.data.durationMinutes,
                observations: body.data.observations,
                exercises: body.data.exercises,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
