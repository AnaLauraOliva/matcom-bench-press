import { IDeleteLocationInputBoundary } from "../../../application/use-cases/locations/delete-location/delete-location-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { DeleteLocationPresenter } from "../../presenters/locations/delete-location-presenter.js";
import { locationIdParamsSchema } from "../../validators/locations/location-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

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
