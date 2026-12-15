import { IListProgramsInputBoundary } from "../../application/use-cases/list-programs/list-programs-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { ListProgramsPresenter } from "../presenters/list-programs-presenter.js";
import { AuthenticatedController } from "./authenticated-controller.js";
import { listProgramsQuerySchema } from "../validators/program-schemas.js";
import { validationError } from "../http/http-responses.js";
export class ListProgramsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listPrograms: IListProgramsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        _request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const parsed = listProgramsQuerySchema.safeParse(_request.query);
        if (!parsed.success) return validationError(parsed.error);
        const { page, limit, ...filters } = parsed.data;
        const presenter = new ListProgramsPresenter();
        await this.listPrograms.execute(
            { actor, filters, page, limit },
            presenter,
        );
        return presenter.getViewModel();
    }
}
