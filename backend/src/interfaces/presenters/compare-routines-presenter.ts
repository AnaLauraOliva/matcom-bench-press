import type {
    ICompareRoutinesOutputBoundary,
    ICompareRoutinesResponse,
} from "../../application/use-cases/compare-routines/compare-routines-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class CompareRoutinesPresenter
    extends BasePresenter
    implements ICompareRoutinesOutputBoundary
{
    presentSuccess(response: ICompareRoutinesResponse): void {
        this.respond(
            ok({ routines: response.routines, comparison: response.comparison }),
        );
    }
}
