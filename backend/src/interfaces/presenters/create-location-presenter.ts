import {
    ICreateLocationOutputBoundary,
    ICreateLocationResponse,
} from "../../application/use-cases/create-location/create-location-boundaries.js";
import { created } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class CreateLocationPresenter
    extends BasePresenter
    implements ICreateLocationOutputBoundary
{
    presentSuccess(response: ICreateLocationResponse): void {
        this.respond(created({ location: response.location }));
    }
}
