import type {
    IListAdminsOutputBoundary,
    IListAdminsResponse,
} from "../../application/use-cases/list-admins/list-admins-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListAdmins
export class ListAdminsPresenter extends BasePresenter implements IListAdminsOutputBoundary {
    presentSuccess(response: IListAdminsResponse): void {
        this.respond(ok({ items: response.items, page: response.page, limit: response.limit, total: response.total, totalPages: response.totalPages }));
    }
}
