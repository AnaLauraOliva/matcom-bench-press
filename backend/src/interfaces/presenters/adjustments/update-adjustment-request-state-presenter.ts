import type {
    IUpdateAdjustmentRequestStateOutputBoundary,
    IUpdateAdjustmentRequestStateResponse,
} from "../../../application/use-cases/adjustments/update-adjustment-request-state/update-adjustment-request-state-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class UpdateAdjustmentRequestStatePresenter
    extends BasePresenter
    implements IUpdateAdjustmentRequestStateOutputBoundary
{
    presentSuccess(response: IUpdateAdjustmentRequestStateResponse): void {
        this.respond(ok(response));
    }
}
