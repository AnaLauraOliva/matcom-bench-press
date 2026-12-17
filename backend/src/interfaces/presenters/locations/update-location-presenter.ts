import {
    IUpdateLocationOutputBoundary,
    IUpdateLocationResponse,
} from "../../../application/use-cases/locations/update-location/update-location-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class UpdateLocationPresenter
    extends BasePresenter
    implements IUpdateLocationOutputBoundary
{
    presentSuccess(response: IUpdateLocationResponse): void {
        this.respond(
            ok({
                location: response.location,
            }),
        );
    }
}
