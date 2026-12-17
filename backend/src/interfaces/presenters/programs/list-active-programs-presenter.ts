import type {
    IListActiveProgramsOutputBoundary,
    IListActiveProgramsResponse,
} from "../../../application/use-cases/programs/list-active-programs/list-active-programs-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListActivePrograms
export class ListActiveProgramsPresenter
    extends BasePresenter
    implements IListActiveProgramsOutputBoundary
{
    presentSuccess(response: IListActiveProgramsResponse): void {
        this.respond(
            ok({
                clientId: response.clientId,
                programs: response.programs,
            }),
        );
    }
}
