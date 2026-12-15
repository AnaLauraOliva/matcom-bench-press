import type { IAdjustmentPerformanceResponse } from "../../application/models/adjustment-performance-response.js";
import type { IGetAdjustmentPerformanceOutputBoundary } from "../../application/use-cases/get-adjustment-performance/get-adjustment-performance-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class GetAdjustmentPerformancePresenter
    extends BasePresenter
    implements IGetAdjustmentPerformanceOutputBoundary
{
    presentSuccess(response: IAdjustmentPerformanceResponse): void {
        this.respond(ok(response));
    }
}
