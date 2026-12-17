import type {
    IGetExerciseAbandonmentReportOutputBoundary,
    IGetExerciseAbandonmentReportResponse,
} from "../../../application/use-cases/reports/get-exercise-abandonment-report/get-exercise-abandonment-report-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

/** Presentador HTTP del reporte de abandono de ejercicios. */
export class GetExerciseAbandonmentReportPresenter
    extends BasePresenter
    implements IGetExerciseAbandonmentReportOutputBoundary
{
    presentSuccess(response: IGetExerciseAbandonmentReportResponse): void {
        this.respond(ok(response));
    }
}
