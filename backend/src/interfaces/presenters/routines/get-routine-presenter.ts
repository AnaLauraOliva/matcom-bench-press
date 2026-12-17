import type {
    IGetRoutineOutputBoundary,
    IGetRoutineResponse,
} from "../../../application/use-cases/routines/get-routine/get-routine-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GetRoutinePresenter
    extends BasePresenter
    implements IGetRoutineOutputBoundary
{
    presentSuccess(response: IGetRoutineResponse): void {
        this.respond(ok({ routine: response.routine }));
    }
}
