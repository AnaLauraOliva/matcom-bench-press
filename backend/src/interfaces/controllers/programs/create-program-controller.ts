import { ICreateProgramInputBoundary } from "../../../application/use-cases/programs/create-program/create-program-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";
import { CreateProgramPresenter } from "../../presenters/programs/create-program-presenter.js";
import { createProgramBodySchema } from "../../validators/programs/program-schemas.js";

// Controlador HTTP del caso de uso CreateProgram
export class CreateProgramController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createProgram: ICreateProgramInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = createProgramBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);
        const presenter = new CreateProgramPresenter();
        await this.createProgram.execute(
            { actor, data: body.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
