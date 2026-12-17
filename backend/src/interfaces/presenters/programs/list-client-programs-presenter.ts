import type {
    IListClientProgramsOutputBoundary,
    IListClientProgramsResponse,
} from "../../../application/use-cases/programs/list-client-programs/list-client-programs-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListClientPrograms
export class ListClientProgramsPresenter extends BasePresenter implements IListClientProgramsOutputBoundary {
    presentSuccess(response: IListClientProgramsResponse): void {
        this.respond(ok({ clientId: response.clientId, enrollments: response.enrollments }));
    }
}
