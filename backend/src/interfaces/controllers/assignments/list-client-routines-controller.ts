import type { IListClientRoutinesInputBoundary } from "../../../application/use-cases/assignments/list-client-routines/list-client-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListClientRoutinesPresenter } from "../../presenters/assignments/list-client-routines-presenter.js";
import {
    clientRoutinesParamsSchema,
    clientRoutinesQuerySchema,
} from "../../validators/assignments/routine-assignment-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListClientRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listClientRoutines: IListClientRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = clientRoutinesParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const query = clientRoutinesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListClientRoutinesPresenter();
        await this.listClientRoutines.execute(
            {
                actor,
                clientId: params.data.id,
                state: query.data.state,
                sortBy: query.data.sortBy,
                sortOrder: query.data.sortOrder,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
