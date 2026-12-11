import { IListRoutinesOutputBoundary, IListRoutinesResponse } from "../../application/use-cases/list-routines/list-routines-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class ListRoutinesPresenter extends BasePresenter implements IListRoutinesOutputBoundary{
    presentSuccess(response: IListRoutinesResponse): void {
        this.respond(ok({
            routines: response.routines,
            total: response.total,
            page: response.page,
            limit: response.limit,
            totalPages: response.totalPages,
        }))
    }
}