import type {
    IGenerateRoutineOutputBoundary,
    IGenerateRoutineResponse,
} from "../../../application/use-cases/routines/generate-routine/generate-routine-boundaries.js";
import { created } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GenerateRoutinePresenter
    extends BasePresenter
    implements IGenerateRoutineOutputBoundary
{
    presentSuccess(response: IGenerateRoutineResponse): void {
        this.respond(created({ routine: response.routine }));
    }
}
