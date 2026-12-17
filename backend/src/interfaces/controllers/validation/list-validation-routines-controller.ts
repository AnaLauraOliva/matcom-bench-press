import type { IListValidationRoutinesInputBoundary } from "../../../application/use-cases/validation/list-validation-routines/list-validation-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListValidationRoutinesPresenter } from "../../presenters/validation/list-validation-routines-presenter.js";
import { pendingRoutinesQuerySchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListValidationRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listValidationRoutines: IListValidationRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = pendingRoutinesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListValidationRoutinesPresenter();
        await this.listValidationRoutines.execute(
            {
                actor,
                page: query.data.page,
                limit: query.data.limit,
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
