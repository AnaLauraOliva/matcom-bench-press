import type {
    IListClientsOutputBoundary,
    IListClientsResponse,
} from "../../../application/use-cases/clients/list-clients/list-clients-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListClients
export class ListClientsPresenter extends BasePresenter implements IListClientsOutputBoundary {
    presentSuccess(response: IListClientsResponse): void {
        this.respond(ok({ items: response.items, page: response.page, limit: response.limit, total: response.total, totalPages: response.totalPages }));
    }
}
