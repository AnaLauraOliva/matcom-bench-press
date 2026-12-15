import type {
    IUpdateManualRoutineOutputBoundary,
    IUpdateManualRoutineResponse,
} from "../../application/use-cases/update-manual-routine/update-manual-routine-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class UpdateManualRoutinePresenter
    extends BasePresenter
    implements IUpdateManualRoutineOutputBoundary
{
    presentSuccess(response: IUpdateManualRoutineResponse): void {
        this.respond(ok({ routine: response.routine }));
    }
}
