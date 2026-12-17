import type { IListClientProgramsInputBoundary } from "../../../application/use-cases/programs/list-client-programs/list-client-programs-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListClientProgramsPresenter } from "../../presenters/programs/list-client-programs-presenter.js";
import { clientIdParamsSchema, clientProgramsQuerySchema } from "../../validators/clients/client-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

// Controlador HTTP del caso de uso ListClientPrograms
export class ListClientProgramsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listClientPrograms: IListClientProgramsInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const params = clientIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const query = clientProgramsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListClientProgramsPresenter();
        await this.listClientPrograms.execute(
            {
                actor,
                clientId: params.data.id,
                state: query.data.state,
                order: {
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
