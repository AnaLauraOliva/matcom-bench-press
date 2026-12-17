import type { IListRoutinesInputBoundary } from "../../../application/use-cases/routines/list-routines/list-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListRoutinesPresenter } from "../../presenters/routines/list-routines-presenter.js";
import { routineListQuerySchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listRoutines: IListRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = routineListQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListRoutinesPresenter();
        await this.listRoutines.execute(
            {
                actor,
                page: query.data.page,
                limit: query.data.limit,
                sortBy: query.data.sortBy,
                sortOrder: query.data.sortOrder,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
