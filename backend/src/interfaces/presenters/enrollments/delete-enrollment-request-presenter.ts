import type { IDeleteEnrollmentRequestOutputBoundary } from "../../../application/use-cases/enrollments/delete-enrollment-request/delete-enrollment-request-boundaries.js";
import { noContent } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class DeleteEnrollmentRequestPresenter
    extends BasePresenter
    implements IDeleteEnrollmentRequestOutputBoundary
{
    presentSuccess(): void {
        this.respond(noContent());
    }
}
