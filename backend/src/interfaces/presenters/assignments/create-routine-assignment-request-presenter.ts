import type {
    ICreateRoutineAssignmentRequestOutputBoundary,
    ICreateRoutineAssignmentRequestResponse,
} from "../../../application/use-cases/assignments/create-routine-assignment-request/create-routine-assignment-request-boundaries.js";
import { created } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class CreateRoutineAssignmentRequestPresenter
    extends BasePresenter
    implements ICreateRoutineAssignmentRequestOutputBoundary
{
    presentSuccess(
        response: ICreateRoutineAssignmentRequestResponse,
    ): void {
        this.respond(created({ request: response.request }));
    }
}
