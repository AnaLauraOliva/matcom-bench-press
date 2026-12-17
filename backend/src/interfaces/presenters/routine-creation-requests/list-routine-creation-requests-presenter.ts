import type {
    IListRoutineCreationRequestsOutputBoundary,
    IListRoutineCreationRequestsResponse,
} from "../../../application/use-cases/routine-creation-requests/list-routine-creation-requests/list-routine-creation-requests-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ListRoutineCreationRequestsPresenter
    extends BasePresenter
    implements IListRoutineCreationRequestsOutputBoundary
{
    presentSuccess(response: IListRoutineCreationRequestsResponse): void {
        this.respond(ok(response));
    }
}
