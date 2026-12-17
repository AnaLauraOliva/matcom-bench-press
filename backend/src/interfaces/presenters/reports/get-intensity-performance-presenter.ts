import type { IGetIntensityPerformanceOutputBoundary } from "../../../application/use-cases/reports/get-intensity-performance/get-intensity-performance-boundaries.js";
import type { IIntensityPerformanceResponse } from "../../../application/models/reports/intensity-performance-response.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GetIntensityPerformancePresenter
    extends BasePresenter
    implements IGetIntensityPerformanceOutputBoundary
{
    presentSuccess(response: IIntensityPerformanceResponse): void {
        this.respond(ok(response));
    }
}
