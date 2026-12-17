import type {
    IGetRoutineValidationHistoryOutputBoundary,
    IGetRoutineValidationHistoryResponse,
} from "../../../application/use-cases/validation/get-routine-validation-history/get-routine-validation-history-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GetRoutineValidationHistoryPresenter
    extends BasePresenter
    implements IGetRoutineValidationHistoryOutputBoundary
{
    presentSuccess(response: IGetRoutineValidationHistoryResponse): void {
        this.respond(ok(response));
    }
}
