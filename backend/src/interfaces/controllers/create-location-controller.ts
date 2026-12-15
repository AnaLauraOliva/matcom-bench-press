import { ICreateLocationInputBoundary } from "../../application/use-cases/create-location/create-location-boundaries.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";
import { CreateLocationPresenter } from "../presenters/create-location-presenter.js";
import { createLocationBodySchema } from "../validators/location-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class CreateLocationController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly createLocation: ICreateLocationInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const body = createLocationBodySchema.safeParse(request.body);
        if(!body.success) return validationError(body.error);

        const presenter = new CreateLocationPresenter();
        await this.createLocation.execute({actor,data: body.data}, presenter);
        return presenter.getViewModel();
    }
}
