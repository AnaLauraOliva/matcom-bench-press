import type { DeleteRoutineOutputBoundary } from "../../application/use-cases/delete-routine/delete-routine-boundaries.js";
import { noContent } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class DeleteRoutinePresenter
    extends BasePresenter
    implements DeleteRoutineOutputBoundary
{
    presentSuccess(): void {
        this.respond(noContent());
    }
}
