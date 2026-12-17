import type {
    IGetProgramTopExercisesOutputBoundary,
    IGetProgramTopExercisesResponse,
} from "../../../application/use-cases/reports/get-program-top-exercises/get-program-top-exercises-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class GetProgramTopExercisesPresenter
    extends BasePresenter
    implements IGetProgramTopExercisesOutputBoundary
{
    presentSuccess(response: IGetProgramTopExercisesResponse): void {
        this.respond(ok(response));
    }
}
