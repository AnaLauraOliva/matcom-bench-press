import type {
    IChangeAssignmentStateOutputBoundary,
    IChangeAssignmentStateResponse,
} from "../../../application/use-cases/assignments/change-assignment-state/change-assignment-state-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class ChangeAssignmentStatePresenter
    extends BasePresenter
    implements IChangeAssignmentStateOutputBoundary
{
    presentSuccess(response: IChangeAssignmentStateResponse): void {
        this.respond(
            ok({
                assignment: {
                    routineId: response.routineId,
                    clientId: response.clientId,
                    state: response.state,
                },
            }),
        );
    }
}
