import type { IGetRoutineValidationHistoryInputBoundary } from "../../../application/use-cases/validation/get-routine-validation-history/get-routine-validation-history-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetRoutineValidationHistoryPresenter } from "../../presenters/validation/get-routine-validation-history-presenter.js";
import {
    routineIdParamsSchema,
    routineValidationHistoryQuerySchema,
} from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class GetRoutineValidationHistoryController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getHistory: IGetRoutineValidationHistoryInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const query = routineValidationHistoryQuerySchema.safeParse(
            request.query,
        );
        if (!query.success) return validationError(query.error);

        const presenter = new GetRoutineValidationHistoryPresenter();
        await this.getHistory.execute(
            {
                actor,
                routineId: params.data.id,
                filters: {
                    search: query.data.search,
                    state: query.data.state,
                    actorId: query.data.actorId,
                    dateFrom: query.data.dateFrom,
                    dateTo: query.data.dateTo,
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                    page: query.data.page,
                    limit: query.data.limit,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
