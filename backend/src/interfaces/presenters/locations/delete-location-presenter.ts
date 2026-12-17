import { IDeleteLocationOutputBoundary } from "../../../application/use-cases/locations/delete-location/delete-location-boundaries.js";
import { noContent } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

export class DeleteLocationPresenter
    extends BasePresenter
    implements IDeleteLocationOutputBoundary
{
    presentSuccess(): void {
        this.respond(noContent());
    }
}
