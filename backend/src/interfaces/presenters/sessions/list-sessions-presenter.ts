import type {
    IListSessionsOutputBoundary,
    IListSessionsResponse,
} from "../../../application/use-cases/sessions/list-sessions/list-sessions-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

/** Presentador HTTP para el historial paginado de sesiones. */
export class ListSessionsPresenter
    extends BasePresenter
    implements IListSessionsOutputBoundary
{
    presentSuccess(response: IListSessionsResponse): void {
        this.respond(ok(response));
    }
}
