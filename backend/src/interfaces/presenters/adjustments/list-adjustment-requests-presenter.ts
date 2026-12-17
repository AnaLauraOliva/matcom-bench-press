import type {
    IListAdjustmentRequestsOutputBoundary,
    IListAdjustmentRequestsResponse,
} from "../../../application/use-cases/adjustments/list-adjustment-requests/list-adjustment-requests-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ListAdjustmentRequestsPresenter
    extends BasePresenter
    implements IListAdjustmentRequestsOutputBoundary
{
    presentSuccess(response: IListAdjustmentRequestsResponse): void {
        this.respond(ok(response));
    }
}
