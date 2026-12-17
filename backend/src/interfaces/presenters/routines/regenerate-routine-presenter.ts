import type {
    IRegenerateRoutineOutputBoundary,
    IRegenerateRoutineResponse,
} from "../../../application/use-cases/routines/regenerate-routine/regenerate-routine-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class RegenerateRoutinePresenter
    extends BasePresenter
    implements IRegenerateRoutineOutputBoundary
{
    presentSuccess(response: IRegenerateRoutineResponse): void {
        this.respond(ok({ routine: response.routine }));
    }
}
