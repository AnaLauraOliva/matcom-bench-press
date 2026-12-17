import type {
    IGetUserOutputBoundary,
    IGetUserResponse,
} from "../../../application/use-cases/users/get-user/get-user-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";
export class GetUserPresenter
    extends BasePresenter
    implements IGetUserOutputBoundary
{
    presentSuccess(response: IGetUserResponse): void {
        this.respond(ok({ user: response.user }));
    }
}
