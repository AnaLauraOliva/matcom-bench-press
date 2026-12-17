import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IAdjustmentRequestResponse } from "../../../models/adjustments/adjustment-request-response.js";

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
