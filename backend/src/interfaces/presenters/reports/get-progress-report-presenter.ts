import type {
    IGetProgressReportOutputBoundary,
    IGetProgressReportResponse,
} from "../../../application/use-cases/reports/get-progress-report/get-progress-report-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

/** Presentador HTTP del reporte de progreso. */
export class GetProgressReportPresenter
    extends BasePresenter
    implements IGetProgressReportOutputBoundary
{
    presentSuccess(response: IGetProgressReportResponse): void {
        this.respond(ok(response));
    }
}
