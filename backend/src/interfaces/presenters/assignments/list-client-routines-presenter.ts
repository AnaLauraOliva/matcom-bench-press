import type {
    IListClientRoutinesOutputBoundary,
    IListClientRoutinesResponse,
} from "../../../application/use-cases/assignments/list-client-routines/list-client-routines-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ListClientRoutinesPresenter
    extends BasePresenter
    implements IListClientRoutinesOutputBoundary
{
    presentSuccess(response: IListClientRoutinesResponse): void {
        this.respond(
            ok({ clientId: response.clientId, routines: response.routines }),
        );
    }
}
