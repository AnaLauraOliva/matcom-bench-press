import type { IListActiveProgramsInputBoundary } from "../../application/use-cases/list-active-programs/list-active-programs-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListActiveProgramsPresenter } from "../presenters/list-active-programs-presenter.js";
import { activeProgramsQuerySchema } from "../validators/enrollment-request-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

// Controlador HTTP del caso de uso ListActivePrograms
export class ListActiveProgramsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listActivePrograms: IListActiveProgramsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = activeProgramsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListActiveProgramsPresenter();
        await this.listActivePrograms.execute(
            { actor, clientId: query.data.clientId },
            presenter,
        );
        return presenter.getViewModel();
    }
}
