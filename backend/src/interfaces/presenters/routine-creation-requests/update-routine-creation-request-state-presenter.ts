import type {
    IUpdateRoutineCreationRequestStateOutputBoundary,
    IUpdateRoutineCreationRequestStateResponse,
} from "../../../application/use-cases/routine-creation-requests/update-routine-creation-request-state/update-routine-creation-request-state-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class UpdateRoutineCreationRequestStatePresenter
    extends BasePresenter
    implements IUpdateRoutineCreationRequestStateOutputBoundary
{
    presentSuccess(
        response: IUpdateRoutineCreationRequestStateResponse,
    ): void {
        this.respond(ok(response));
    }
}
