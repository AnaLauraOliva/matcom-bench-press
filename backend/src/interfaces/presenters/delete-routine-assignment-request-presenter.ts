import type { IDeleteRoutineAssignmentRequestOutputBoundary } from "../../application/use-cases/delete-routine-assignment-request/delete-routine-assignment-request-boundaries.js";
import { noContent } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class DeleteRoutineAssignmentRequestPresenter
    extends BasePresenter
    implements IDeleteRoutineAssignmentRequestOutputBoundary
{
    presentSuccess(): void {
        this.respond(noContent());
    }
}
