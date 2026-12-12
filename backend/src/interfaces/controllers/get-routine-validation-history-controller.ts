import type { IGetRoutineValidationHistoryInputBoundary } from "../../application/use-cases/get-routine-validation-history/get-routine-validation-history-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { GetRoutineValidationHistoryPresenter } from "../presenters/get-routine-validation-history-presenter.js";
import { routineIdParamsSchema } from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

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

        const presenter = new GetRoutineValidationHistoryPresenter();
        await this.getHistory.execute(
            { actor, routineId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
