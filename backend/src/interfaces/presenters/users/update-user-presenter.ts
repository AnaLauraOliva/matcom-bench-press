import type {
    IUpdateUserOutputBoundary,
    IUpdateUserResponse,
} from "../../../application/use-cases/users/update-user/update-user-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class UpdateUserPresenter
    extends BasePresenter
    implements IUpdateUserOutputBoundary
{
    presentSuccess(response: IUpdateUserResponse): void {
        this.respond(ok({ user: response.user }));
    }
}
