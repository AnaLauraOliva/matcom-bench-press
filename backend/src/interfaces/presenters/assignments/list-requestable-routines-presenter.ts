import type {
    IListRequestableRoutinesOutputBoundary,
    IListRequestableRoutinesResponse,
} from "../../../application/use-cases/assignments/list-requestable-routines/list-requestable-routines-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListRequestableRoutines
export class ListRequestableRoutinesPresenter
    extends BasePresenter
    implements IListRequestableRoutinesOutputBoundary
{
    presentSuccess(response: IListRequestableRoutinesResponse): void {
        this.respond(
            ok({
                clientId: response.clientId,
                routines: response.routines,
            }),
        );
    }
}
