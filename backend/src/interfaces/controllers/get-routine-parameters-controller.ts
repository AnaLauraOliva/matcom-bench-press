import { IGetRoutineParametersInputBoundary } from "../../application/use-cases/get-routine-parameters/get-routine-parameters-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { GetRoutineParametersPresenter } from "../presenters/get-routine-parameters-presenter.js";
import { routineIdParamsSchema } from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class GetRoutineParametersController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getRoutineParameters: IGetRoutineParametersInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const presenter = new GetRoutineParametersPresenter();
        await this.getRoutineParameters.execute(
            { actor, routineId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
