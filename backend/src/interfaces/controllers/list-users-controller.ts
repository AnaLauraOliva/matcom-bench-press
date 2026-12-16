import type { IListUsersInputBoundary } from "../../application/use-cases/list-users/list-users-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListUsersPresenter } from "../presenters/list-users-presenter.js";
import { listUsersQuerySchema } from "../validators/user-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

// Controlador HTTP del caso de uso ListUsers
export class ListUsersController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listUsers: IListUsersInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = listUsersQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListUsersPresenter();
        await this.listUsers.execute(
            { actor, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
