import type { IUpdateManualRoutineInputBoundary } from "../../../application/use-cases/routines/update-manual-routine/update-manual-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { UpdateManualRoutinePresenter } from "../../presenters/routines/update-manual-routine-presenter.js";
import {
    manualRoutineBodySchema,
    routineIdParamsSchema,
} from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class UpdateManualRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly updateManualRoutine: IUpdateManualRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = manualRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new UpdateManualRoutinePresenter();
        await this.updateManualRoutine.execute(
            { actor, routineId: params.data.id, data: body.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
