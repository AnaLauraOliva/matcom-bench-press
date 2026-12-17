import { IUpdateLocationInputBoundary } from "../../../application/use-cases/locations/update-location/update-location-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { UpdateLocationPresenter } from "../../presenters/locations/update-location-presenter.js";
import {
    locationIdParamsSchema,
    updateLocationBodySchema,
} from "../../validators/locations/location-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class UpdateLocationController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly updateLocation: IUpdateLocationInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = locationIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = updateLocationBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new UpdateLocationPresenter();
        await this.updateLocation.execute(
            {
                actor,
                locationId: params.data.id,
                changes: body.data,
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
