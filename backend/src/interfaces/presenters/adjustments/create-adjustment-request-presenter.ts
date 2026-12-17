import type {
    ICreateAdjustmentRequestOutputBoundary,
    ICreateAdjustmentRequestResponse,
} from "../../../application/use-cases/adjustments/create-adjustment-request/create-adjustment-request-boundaries.js";
import { created } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class CreateAdjustmentRequestPresenter
    extends BasePresenter
    implements ICreateAdjustmentRequestOutputBoundary
{
    presentSuccess(response: ICreateAdjustmentRequestResponse): void {
        this.respond(created(response));
    }
}
