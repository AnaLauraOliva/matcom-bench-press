import {
    IAcceptRoutineOutputBoundary,
    IAcceptRoutineResponse,
} from "../../../application/use-cases/validation/accept-routine/accept-routine-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class AcceptRoutinePresenter
    extends BasePresenter
    implements IAcceptRoutineOutputBoundary
{
    presentSuccess(response: IAcceptRoutineResponse): void {
        this.respond(ok(response.routine));
    }
}
