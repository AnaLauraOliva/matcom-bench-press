import type {
    IAssignRoutineOutputBoundary,
    IAssignRoutineResponse,
} from "../../../application/use-cases/assignments/assign-routine/assign-routine-boundaries.js";
import { created } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class AssignRoutinePresenter
    extends BasePresenter
    implements IAssignRoutineOutputBoundary
{
    presentSuccess(response: IAssignRoutineResponse): void {
        this.respond(
            created({
                assignment: {
                    routineId: response.routineId,
                    clientId: response.clientId,
                },
            }),
        );
    }
}
