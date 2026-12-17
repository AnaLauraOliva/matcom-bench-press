import type {
    IGetAdjustmentRequestOutputBoundary,
    IGetAdjustmentRequestResponse,
} from "../../../application/use-cases/adjustments/get-adjustment-request/get-adjustment-request-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GetAdjustmentRequestPresenter
    extends BasePresenter
    implements IGetAdjustmentRequestOutputBoundary
{
    presentSuccess(response: IGetAdjustmentRequestResponse): void {
        this.respond(ok(response));
    }
}
