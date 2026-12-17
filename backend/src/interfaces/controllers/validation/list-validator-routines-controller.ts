import type { IListValidatorRoutinesInputBoundary } from "../../../application/use-cases/validation/list-validator-routines/list-validator-routines-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { ListValidatorRoutinesPresenter } from "../../presenters/validation/list-validator-routines-presenter.js";
import {
    validatorIdParamsSchema,
    validatorRoutinesQuerySchema,
} from "../../validators/validation/validator-routines-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class ListValidatorRoutinesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly listValidatorRoutines: IListValidatorRoutinesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = validatorIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const query = validatorRoutinesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new ListValidatorRoutinesPresenter();
        await this.listValidatorRoutines.execute(
            {
                actor,
                validatorId: params.data.id,
                filters: {
                    state: query.data.state,
                    dateFrom: query.data.dateFrom,
                    dateTo: query.data.dateTo,
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                    page: query.data.page,
                    limit: query.data.limit,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
