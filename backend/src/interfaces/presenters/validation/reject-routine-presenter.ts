import {
    IRejectRoutineOutputBoundary,
    IRejectRoutineResponse,
} from "../../../application/use-cases/validation/reject-routine/reject-routine-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class RejectRoutinePresenter
    extends BasePresenter
    implements IRejectRoutineOutputBoundary
{
    presentSuccess(response: IRejectRoutineResponse): void {
        this.respond(ok(response.routine));
    }
}
