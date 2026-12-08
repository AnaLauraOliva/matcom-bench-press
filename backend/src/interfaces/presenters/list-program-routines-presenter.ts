import { BasePresenter } from "./base-presenter.js";
import {
    IProgramRoutinesOutputBoundary,
    IProgramRoutinesResponse,
} from "../../application/use-cases/list-program-routines/list-program-routines-boundaries.js";

export class ListProgramRoutinesPresenter
    extends BasePresenter
    implements IProgramRoutinesOutputBoundary
{
    presentSuccess(response: IProgramRoutinesResponse): void {
        this.presentSuccess({
            program: response.program,
            routines: response.routines,
        });
    }
}
