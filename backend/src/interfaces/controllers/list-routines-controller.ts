import type { IListRoutinesInputBoundary } from "../../application/use-cases/list-routines/list-routines-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { ListRoutinesPresenter } from "../presenters/list-routines-presenter.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class ListRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listRoutines: IListRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        _request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const presenter = new ListRoutinesPresenter();
        await this.listRoutines.execute({ actor }, presenter);
        return presenter.getViewModel();
    }
}
