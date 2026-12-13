import type {
    ICreateRoutineCreationRequestOutputBoundary,
    ICreateRoutineCreationRequestResponse,
} from "../../application/use-cases/create-routine-creation-request/create-routine-creation-request-boundaries.js";
import { created } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class CreateRoutineCreationRequestPresenter
    extends BasePresenter
    implements ICreateRoutineCreationRequestOutputBoundary
{
    presentSuccess(response: ICreateRoutineCreationRequestResponse): void {
        this.respond(created(response));
    }
}
