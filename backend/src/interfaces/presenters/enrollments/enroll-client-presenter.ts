import {
    IEnrollClientOutputBoundary,
    IEnrollClientResponse,
} from "../../../application/use-cases/enrollments/enroll-client/enroll-client-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso EnrollClient
export class EnrollClientPresenter
    extends BasePresenter
    implements IEnrollClientOutputBoundary
{
    presentSuccess(response: IEnrollClientResponse): void {
        this.respond(ok({ enrollment: response }));
    }
}
