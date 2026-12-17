import type { ICreateManualRoutineInputBoundary } from "../../../application/use-cases/routines/create-manual-routine/create-manual-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { CreateManualRoutinePresenter } from "../../presenters/routines/create-manual-routine-presenter.js";
import { manualRoutineBodySchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class CreateManualRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createManualRoutine: ICreateManualRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = manualRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new CreateManualRoutinePresenter();
        await this.createManualRoutine.execute(
            { actor, data: body.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
