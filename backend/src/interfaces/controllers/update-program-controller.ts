import { IUpdateProgramInputBoundary } from "../../application/use-cases/update-program/update-program-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { AuthenticatedController } from "./authenticated-controller.js";
import { UpdateProgramPresenter } from "../presenters/update-program-presenter.js";
import { programIdParamsSchema, updateProgramBodySchema } from "../validators/program-schemas.js";

// Controlador HTTP del caso de uso UpdateProgram
export class UpdateProgramController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly updateProgram: IUpdateProgramInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = programIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const body = updateProgramBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);
        const presenter = new UpdateProgramPresenter();
        await this.updateProgram.execute(
            { actor, programId: params.data.id, changes: body.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
