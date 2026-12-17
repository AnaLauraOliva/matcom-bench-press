import {
    IGetProgramOutputBoundary,
    IGetProgramResponse,
} from "../../../application/use-cases/programs/get-program/get-program-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso GetProgram
export class GetProgramPresenter
    extends BasePresenter
    implements IGetProgramOutputBoundary
{
    presentSuccess(response: IGetProgramResponse): void {
        this.respond(ok({ program: response.program }));
    }
}
