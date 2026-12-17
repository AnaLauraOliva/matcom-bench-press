import type {
    IGetRoutineInputBoundary,
} from "../../../application/use-cases/routines/get-routine/get-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetRoutinePresenter } from "../../presenters/routines/get-routine-presenter.js";
import {
    routineBlocksQuerySchema,
    routineIdParamsSchema,
} from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class GetRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getRoutine: IGetRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const query = routineBlocksQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const includeBlocks = query.data.blocks === "true";

        const presenter = new GetRoutinePresenter();
        await this.getRoutine.execute(
            { actor, routineId: params.data.id, includeBlocks },
            presenter,
        );
        return presenter.getViewModel();
    }
}
