import type {
    IListAdjustmentTrainersOutputBoundary,
    IListAdjustmentTrainersResponse,
} from "../../application/use-cases/list-adjustment-trainers/list-adjustment-trainers-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class ListAdjustmentTrainersPresenter
    extends BasePresenter
    implements IListAdjustmentTrainersOutputBoundary
{
    presentSuccess(response: IListAdjustmentTrainersResponse): void {
        this.respond(ok(response));
    }
}
