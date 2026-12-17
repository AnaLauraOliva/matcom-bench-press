import { IListLocationsInputBoundary } from "../../../application/use-cases/locations/list-locations-with-access/list-locations-with-access-boundaries.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import { SessionResolver } from "../../http/session-resolver.js";
import { ListLocationsWithAccessPresenter } from "../../presenters/locations/list-locations-with-access-presenter.js";
import { listLocationQuerySchema } from "../../validators/locations/location-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListLocationsWithAccessController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listLocation: IListLocationsInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = listLocationQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const { page, limit, ...filters } = query.data;
        const presenter = new ListLocationsWithAccessPresenter();
        await this.listLocation.execute(
            { actor, filters, page, limit },
            presenter,
        );
        return presenter.getViewModel();
    }
}
