import type {
    IGetRoutinePerformanceOutputBoundary,
    IGetRoutinePerformanceResponse,
} from "../../../application/use-cases/reports/get-routine-performance/get-routine-performance-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

/** Presentador HTTP del reporte de desempeño por rutina e intensidad. */
export class GetRoutinePerformancePresenter
    extends BasePresenter
    implements IGetRoutinePerformanceOutputBoundary
{
    presentSuccess(response: IGetRoutinePerformanceResponse): void {
        this.respond(ok(response));
    }
}
