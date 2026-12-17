import {
    ISetTrainerPermissionsOutputBoundary,
    ISetTrainerPermissionsResponse,
} from "../../../application/use-cases/trainers/set-trainer-permissions/set-trainer-permissions-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso SetTrainerPermissions
export class SetTrainerPermissionsPresenter
    extends BasePresenter
    implements ISetTrainerPermissionsOutputBoundary
{
    presentSuccess(response: ISetTrainerPermissionsResponse): void {
        this.respond(ok({ permissions: response }));
    }
}
