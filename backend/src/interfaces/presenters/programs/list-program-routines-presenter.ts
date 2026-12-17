import { BasePresenter } from "../shared/base-presenter.js";
import {
    IProgramRoutinesOutputBoundary,
    IProgramRoutinesResponse,
} from "../../../application/use-cases/programs/list-program-routines/list-program-routines-boundaries.js";
import { ok } from "../../http/http-responses.js";
export class ListProgramRoutinesPresenter
    extends BasePresenter
    implements IProgramRoutinesOutputBoundary
{
    presentSuccess(response: IProgramRoutinesResponse): void {
        this.respond(ok({
            program: response.program,
            routines: response.routines,
            total: response.total,
            page: response.page,
            limit: response.limit,
            totalPages: response.totalPages,
        }))
    }
}
