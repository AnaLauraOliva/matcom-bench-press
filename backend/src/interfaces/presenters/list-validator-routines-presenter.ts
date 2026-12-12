import type {
    IListValidatorRoutinesOutputBoundary,
    IListValidatorRoutinesResponse,
} from "../../application/use-cases/list-validator-routines/list-validator-routines-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class ListValidatorRoutinesPresenter
    extends BasePresenter
    implements IListValidatorRoutinesOutputBoundary
{
    presentSuccess(response: IListValidatorRoutinesResponse): void {
        this.respond(ok(response));
    }
}
