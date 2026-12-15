import {
    IUpdateProgramOutputBoundary,
    IUpdateProgramResponse,
} from "../../application/use-cases/update-program/update-program-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

// Presenta la respuesta HTTP del caso de uso UpdateProgram
export class UpdateProgramPresenter
    extends BasePresenter
    implements IUpdateProgramOutputBoundary
{
    presentSuccess(response: IUpdateProgramResponse): void {
        this.respond(ok({ program: response.program }));
    }
}
