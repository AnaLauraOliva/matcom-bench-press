import { IGetProgramInputBoundary } from "../../../application/use-cases/programs/get-program/get-program-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";
import { GetProgramPresenter } from "../../presenters/programs/get-program-presenter.js";
import { programIdParamsSchema } from "../../validators/programs/program-schemas.js";

// Controlador HTTP del caso de uso GetProgram
export class GetProgramController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getProgram: IGetProgramInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = programIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const presenter = new GetProgramPresenter();
        await this.getProgram.execute(
            { actor, programId: params.data.id },
            presenter,
        );
        return presenter.getViewModel();
    }
}
