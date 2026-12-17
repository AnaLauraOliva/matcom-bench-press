import type {
    IListTrainerProgramsOutputBoundary,
    IListTrainerProgramsResponse,
} from "../../../application/use-cases/programs/list-trainer-programs/list-trainer-programs-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListTrainerPrograms
export class ListTrainerProgramsPresenter extends BasePresenter implements IListTrainerProgramsOutputBoundary {
    presentSuccess(response: IListTrainerProgramsResponse): void {
        this.respond(ok({ trainerId: response.trainerId, programs: response.programs }));
    }
}
