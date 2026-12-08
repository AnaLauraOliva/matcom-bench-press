import { ok } from "../http/http-responses.js";
import {
    IListProgramsOutputBoundary,
    IListProgramsResponse,
} from "../../application/use-cases/list-programs/list-programs-boundaries.js";
import { BasePresenter } from "./base-presenter.js";
export class ListProgramsPresenter
    extends BasePresenter
    implements IListProgramsOutputBoundary
{
    presentSuccess(response: IListProgramsResponse): void {
        this.respond(ok({ programs: response.programs }));
    }
}
