import type {
    IListRoutineAssignmentRequestsOutputBoundary,
    IListRoutineAssignmentRequestsResponse,
} from "../../../application/use-cases/assignments/list-routine-assignment-requests/list-routine-assignment-requests-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ListRoutineAssignmentRequestsPresenter
    extends BasePresenter
    implements IListRoutineAssignmentRequestsOutputBoundary
{
    presentSuccess(
        response: IListRoutineAssignmentRequestsResponse,
    ): void {
        this.respond(ok({ requests: response.requests }));
    }
}
