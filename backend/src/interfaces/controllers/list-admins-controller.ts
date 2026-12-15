import type { IListAdminsInputBoundary } from "../../application/use-cases/list-admins/list-admins-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListAdminsPresenter } from "../presenters/list-admins-presenter.js";
import { listAdminsQuerySchema } from "../validators/admin-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

// Controlador HTTP del caso de uso ListAdmins
export class ListAdminsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listAdmins: IListAdminsInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = listAdminsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListAdminsPresenter();
        await this.listAdmins.execute(
            { actor, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
