import type {
    ICreateEnrollmentRequestOutputBoundary,
    ICreateEnrollmentRequestResponse,
} from "../../../application/use-cases/enrollments/create-enrollment-request/create-enrollment-request-boundaries.js";
import { created } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class CreateEnrollmentRequestPresenter
    extends BasePresenter
    implements ICreateEnrollmentRequestOutputBoundary
{
    presentSuccess(response: ICreateEnrollmentRequestResponse): void {
        this.respond(created({ request: response.request }));
    }
}
