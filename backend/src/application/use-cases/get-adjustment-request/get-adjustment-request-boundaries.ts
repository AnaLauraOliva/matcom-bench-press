import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdjustmentRequestResponse } from "../../models/adjustment-request-response.js";

export interface IGetAdjustmentRequestInput {
    readonly actor: IUserActor;
    readonly requestId: number;
}

export interface IGetAdjustmentRequestResponse {
    readonly request: IAdjustmentRequestResponse;
}

export interface IGetAdjustmentRequestInputBoundary {
    execute(
        request: IGetAdjustmentRequestInput,
        output: IGetAdjustmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface IGetAdjustmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetAdjustmentRequestResponse): void;
}
