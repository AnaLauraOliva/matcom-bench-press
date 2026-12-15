import { IGetRoutineParametersOutputBoundary, IGetRoutineParametersResponse } from "../../application/use-cases/get-routine-parameters/get-routine-parameters-boundaries.js";
import { ok } from "../http/http-responses.js";
import { BasePresenter } from "./base-presenter.js";

export class GetRoutineParametersPresenter extends BasePresenter implements IGetRoutineParametersOutputBoundary{
    presentSuccess(response: IGetRoutineParametersResponse): void {
        this.respond(ok({parameters: response.parameters}))
    }
}