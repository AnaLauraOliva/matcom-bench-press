import {
    ICreateProgramOutputBoundary,
    ICreateProgramResponse,
} from "../../../application/use-cases/programs/create-program/create-program-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso CreateProgram
export class CreateProgramPresenter
    extends BasePresenter
    implements ICreateProgramOutputBoundary
{
    presentSuccess(response: ICreateProgramResponse): void {
        this.respond(ok({ program: response.program }));
    }
}
