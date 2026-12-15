import {
    IListLocationsOutputBoundary,
    IListLocationsResponse,
} from "../../application/use-cases/list-locations-with-access/list-locations-with-access-boundaries.js";
import { BasePresenter } from "./base-presenter.js";
import { ok } from "../http/http-responses.js";

export class ListLocationsWithAccessPresenter
    extends BasePresenter
    implements IListLocationsOutputBoundary
{
    presentSuccess(response: IListLocationsResponse): void {
        this.respond(
            ok({
                items: response.items,
                page: response.page,
                limit: response.limit,
                total: response.total,
                totalPages: response.totalPages,
            }),
        );
    }
}
