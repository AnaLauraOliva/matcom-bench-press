import { ISetTrainerPermissionsInputBoundary } from "../../../application/use-cases/trainers/set-trainer-permissions/set-trainer-permissions-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";
import { SetTrainerPermissionsPresenter } from "../../presenters/trainers/set-trainer-permissions-presenter.js";
import { programTrainerParamsSchema, trainerPermissionsBodySchema } from "../../validators/programs/program-schemas.js";

// Controlador HTTP del caso de uso SetTrainerPermissions
export class SetTrainerPermissionsController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly setTrainerPermissions: ISetTrainerPermissionsInputBoundary,
    ) {
        super(sessions);
    }
    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = programTrainerParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);
        const body = trainerPermissionsBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);
        const presenter = new SetTrainerPermissionsPresenter();
        await this.setTrainerPermissions.execute(
            {
                actor,
                programId: params.data.id,
                trainerId: params.data.trainerId,
                permissions: body.data,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
