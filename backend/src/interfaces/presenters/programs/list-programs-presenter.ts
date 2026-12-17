import { ok } from "../../http/http-responses.js";
import {
    IListProgramsOutputBoundary,
    IListProgramsResponse,
} from "../../../application/use-cases/programs/list-programs/list-programs-boundaries.js";
import { BasePresenter } from "../shared/base-presenter.js";
export class ListProgramsPresenter
    extends BasePresenter
    implements IListProgramsOutputBoundary
{
    presentSuccess(response: IListProgramsResponse): void {
        this.respond(ok({
            programs: response.programs,
            total: response.total,
            page: response.page,
            limit: response.limit,
            totalPages: response.totalPages,
        }));
    }
}
