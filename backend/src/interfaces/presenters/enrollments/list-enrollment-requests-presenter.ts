import type {
    IListEnrollmentRequestsOutputBoundary,
    IListEnrollmentRequestsResponse,
} from "../../../application/use-cases/enrollments/list-enrollment-requests/list-enrollment-requests-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ListEnrollmentRequestsPresenter
    extends BasePresenter
    implements IListEnrollmentRequestsOutputBoundary
{
    presentSuccess(response: IListEnrollmentRequestsResponse): void {
        this.respond(ok({ requests: response.requests }));
    }
}
