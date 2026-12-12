import type {
    ICreateManualRoutineOutputBoundary,
    ICreateManualRoutineResponse,
} from "../../application/use-cases/create-manual-routine/create-manual-routine-boundaries.js";
import { created } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class CreateManualRoutinePresenter
    extends BasePresenter
    implements ICreateManualRoutineOutputBoundary
{
    presentSuccess(response: ICreateManualRoutineResponse): void {
        this.respond(created({ routine: response.routine }));
    }
}
