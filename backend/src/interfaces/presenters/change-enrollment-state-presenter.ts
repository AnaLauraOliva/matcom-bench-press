import type {
    IChangeEnrollmentStateOutputBoundary,
    IChangeEnrollmentStateResponse,
} from "../../application/use-cases/change-enrollment-state/change-enrollment-state-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ChangeEnrollmentState
export class ChangeEnrollmentStatePresenter extends BasePresenter implements IChangeEnrollmentStateOutputBoundary {
    presentSuccess(response: IChangeEnrollmentStateResponse): void {
        this.respond(
            ok({
                ...(response.enrollment !== undefined && {
                    enrollment: response.enrollment,
                }),
                ...(response.request !== undefined && {
                    request: response.request,
                }),
            }),
        );
    }
}
