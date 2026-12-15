import type { IListAdjustmentTrainersInputBoundary } from "../../application/use-cases/list-adjustment-trainers/list-adjustment-trainers-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListAdjustmentTrainersPresenter } from "../presenters/list-adjustment-trainers-presenter.js";
import { routineIdParamsSchema } from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class ListAdjustmentTrainersController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listAdjustmentTrainers: IListAdjustmentTrainersInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const presenter = new ListAdjustmentTrainersPresenter();
        await this.listAdjustmentTrainers.execute(
            { actor, routineId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
