import type {
    ILoginOutputBoundary,
    ILoginResponse,
} from "../../../application/use-cases/auth/login/login-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";
export class LoginPresenter
    extends BasePresenter
    implements ILoginOutputBoundary
{
    presentSuccess(response: ILoginResponse): void {
        this.respond(ok({ token: response.token, user: response.user }));
    }
}
