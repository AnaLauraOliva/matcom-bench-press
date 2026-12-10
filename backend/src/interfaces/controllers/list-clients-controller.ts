import type { IListClientsInputBoundary } from "../../application/use-cases/list-clients/list-clients-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListClientsPresenter } from "../presenters/list-clients-presenter.js";
import { listClientsQuerySchema } from "../validators/client-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

// Controlador HTTP del caso de uso ListClients
export class ListClientsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listClients: IListClientsInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = listClientsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListClientsPresenter();
        await this.listClients.execute(
            { actor, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
