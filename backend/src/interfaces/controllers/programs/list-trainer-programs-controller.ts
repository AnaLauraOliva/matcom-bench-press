import type { IListTrainerProgramsInputBoundary } from "../../../application/use-cases/programs/list-trainer-programs/list-trainer-programs-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListTrainerProgramsPresenter } from "../../presenters/programs/list-trainer-programs-presenter.js";
import { trainerIdParamsSchema, trainerProgramsQuerySchema } from "../../validators/trainers/trainer-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

// Controlador HTTP del caso de uso ListTrainerPrograms
export class ListTrainerProgramsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listTrainerPrograms: IListTrainerProgramsInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const params = trainerIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const query = trainerProgramsQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);
        const presenter = new ListTrainerProgramsPresenter();
        await this.listTrainerPrograms.execute(
            { actor, trainerId: params.data.id, filters: query.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
