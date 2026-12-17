import type { ICompareRoutinesInputBoundary } from "../../../application/use-cases/routines/compare-routines/compare-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { CompareRoutinesPresenter } from "../../presenters/routines/compare-routines-presenter.js";
import { routineComparisonQuerySchema } from "../../validators/routines/routine-comparison-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class CompareRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly compareRoutines: ICompareRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = routineComparisonQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new CompareRoutinesPresenter();
        await this.compareRoutines.execute(
            { actor, routineIds: query.data.ids },
            presenter,
        );
        return presenter.getViewModel();
    }
}
