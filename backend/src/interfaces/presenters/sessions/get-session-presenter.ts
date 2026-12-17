import type {
    IGetSessionOutputBoundary,
    IGetSessionResponse,
} from "../../../application/use-cases/sessions/get-session/get-session-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

/** Presentador HTTP para el detalle de una sesión de entrenamiento. */
export class GetSessionPresenter
    extends BasePresenter
    implements IGetSessionOutputBoundary
{
    presentSuccess(response: IGetSessionResponse): void {
        this.respond(ok(response));
    }
}
