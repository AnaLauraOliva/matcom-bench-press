import { IProgramRoutinesInputBoundary } from "../../application/use-cases/list-program-routines/list-program-routines-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { ListProgramRoutinesPresenter } from "../presenters/list-program-routines-presenter.js";
import { programIdParamsSchema, programRoutinesQuerySchema } from "../validators/program-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class ListProgramRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listProgramRoutines: IProgramRoutinesInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = await programIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const query = await programRoutinesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const { page, limit, ...filters } = query.data;
        const presenter = new ListProgramRoutinesPresenter();
        await this.listProgramRoutines.execute(
            { actor, programId: params.data.id, filters, page, limit },
            presenter,
        );
        return presenter.getViewModel();
    }
}
