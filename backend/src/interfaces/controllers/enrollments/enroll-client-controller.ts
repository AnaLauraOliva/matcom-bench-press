import { IEnrollClientInputBoundary } from "../../../application/use-cases/enrollments/enroll-client/enroll-client-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";
import { EnrollClientPresenter } from "../../presenters/enrollments/enroll-client-presenter.js";
import { programIdParamsSchema, enrollClientBodySchema } from "../../validators/programs/program-schemas.js";

// Controlador HTTP del caso de uso EnrollClient
export class EnrollClientController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly enrollClient: IEnrollClientInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = programIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        // Un body sin estado deja que el tipo de solicitud decida el estado final.
        const body = enrollClientBodySchema.safeParse(request.body ?? {});
        if (!body.success) return validationError(body.error);
        const presenter = new EnrollClientPresenter();
        await this.enrollClient.execute(
            {
                actor,
                programId: params.data.id,
                clientId: body.data.clientId,
                state: body.data.state,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
