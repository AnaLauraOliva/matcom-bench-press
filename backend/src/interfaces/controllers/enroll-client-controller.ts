import { IEnrollClientInputBoundary } from "../../application/use-cases/enroll-client/enroll-client-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { AuthenticatedController } from "./authenticated-controller.js";
import { EnrollClientPresenter } from "../presenters/enroll-client-presenter.js";
import { programClientParamsSchema, enrollClientBodySchema } from "../validators/program-schemas.js";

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
        const params = programClientParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        // Un body vacío equivale a inscribir como "Activo"
        const body = enrollClientBodySchema.safeParse(request.body ?? {});
        if (!body.success) return validationError(body.error);
        const presenter = new EnrollClientPresenter();
        await this.enrollClient.execute(
            {
                actor,
                programId: params.data.id,
                clientId: params.data.clientId,
                state: body.data.state,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
