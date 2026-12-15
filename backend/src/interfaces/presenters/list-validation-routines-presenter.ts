import {
    IListValidationRoutinesOutputBoundary,
    IListValidationRoutinesResponse,
} from "../../application/use-cases/list-validation-routines/list-validation-routines-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class ListValidationRoutinesPresenter
    extends BasePresenter
    implements IListValidationRoutinesOutputBoundary
{
    presentSuccess(response: IListValidationRoutinesResponse): void {
        this.respond(
            ok({
                routines: response.routines,
                total: response.total,
                page: response.page,
                limit: response.limit,
                totalPages: response.totalPages,
            }),
        );
    }
}
