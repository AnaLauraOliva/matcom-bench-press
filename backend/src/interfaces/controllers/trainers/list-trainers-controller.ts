import type { IListTrainersInputBoundary } from "../../../application/use-cases/trainers/list-trainers/list-trainers-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListTrainersPresenter } from "../../presenters/trainers/list-trainers-presenter.js";
import { listTrainersQuerySchema } from "../../validators/trainers/trainer-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

// Controlador HTTP del caso de uso ListTrainers
export class ListTrainersController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listTrainers: IListTrainersInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = listTrainersQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListTrainersPresenter();
        await this.listTrainers.execute(
            { actor, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
