import type {
    IRegisterSessionOutputBoundary,
    IRegisterSessionResponse,
} from "../../application/use-cases/register-session/register-session-boundaries.js";
import { created } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

/** Presentador HTTP para el registro de una sesión de entrenamiento. */
export class RegisterSessionPresenter
    extends BasePresenter
    implements IRegisterSessionOutputBoundary
{
    presentSuccess(response: IRegisterSessionResponse): void {
        this.respond(created(response));
    }
}
