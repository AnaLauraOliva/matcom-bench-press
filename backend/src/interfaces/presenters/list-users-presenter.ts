import type {
    IListUsersOutputBoundary,
    IListUsersResponse,
} from "../../application/use-cases/list-users/list-users-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListUsers
export class ListUsersPresenter extends BasePresenter implements IListUsersOutputBoundary {
    presentSuccess(response: IListUsersResponse): void {
        this.respond(ok({ items: response.items, page: response.page, limit: response.limit, total: response.total, totalPages: response.totalPages }));
    }
}
