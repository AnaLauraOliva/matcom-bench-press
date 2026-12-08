import type { ITargetUserRequest } from "../../application/models/target-user-request.js";
import type { IUpdateUserInputBoundary } from "../../application/use-cases/update-user/update-user-boundaries.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { UpdateUserPresenter } from "../presenters/update-user-presenter.js";
import { updateUserBodySchema } from "../validators/user-schemas.js";
import { TargetUserController } from "./target-user-controller.js";

export class UpdateUserController extends TargetUserController {
    constructor(
        sessions: SessionResolver,
        private readonly updateUser: IUpdateUserInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        request: ITargetUserRequest,
        httpRequest: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = updateUserBodySchema.safeParse(httpRequest.body);
        if (!body.success) return validationError(body.error);

        const presenter = new UpdateUserPresenter();
        await this.updateUser.execute(
            { ...request, changes: body.data },
            presenter,
        );
        return presenter.getViewModel();
    }
}
