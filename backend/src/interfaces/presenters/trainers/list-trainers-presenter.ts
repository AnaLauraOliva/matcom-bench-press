import type {
    IListTrainersOutputBoundary,
    IListTrainersResponse,
} from "../../../application/use-cases/trainers/list-trainers/list-trainers-boundaries.js";
import { ok } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Presenta la respuesta HTTP del caso de uso ListTrainers
export class ListTrainersPresenter extends BasePresenter implements IListTrainersOutputBoundary {
    presentSuccess(response: IListTrainersResponse): void {
        this.respond(ok({ items: response.items, page: response.page, limit: response.limit, total: response.total, totalPages: response.totalPages }));
    }
}
