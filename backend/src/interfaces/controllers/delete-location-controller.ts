import { IDeleteLocationInputBoundary } from "../../application/use-cases/delete-location/delete-location-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { DeleteLocationPresenter } from "../presenters/delete-location-presenter.js";
import { locationIdParamsSchema } from "../validators/location-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class DeleteLocationController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly deleteLocation: IDeleteLocationInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const params = locationIdParamsSchema.safeParse(request.params);
        if(!params.success) return validationError(params.error);

        const presenter = new DeleteLocationPresenter();
        await this.deleteLocation.execute({actor, locationId: params.data.id}, presenter);
        return presenter.getViewModel();
    }
}
