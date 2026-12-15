import type { AdjustmentRequestTargetState } from "../../../domain/entities/adjustment-request.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdjustmentRequestResponse } from "../../models/adjustment-request-response.js";

export interface IUpdateAdjustmentRequestStateInput {
    readonly actor: IUserActor;
    readonly requestId: number;
    readonly state: AdjustmentRequestTargetState;
    readonly newRoutineId?: number;
    readonly result?: string | null;
}

export interface IUpdateAdjustmentRequestStateResponse {
    readonly request: IAdjustmentRequestResponse;
}

export interface IUpdateAdjustmentRequestStateInputBoundary {
    execute(
        request: IUpdateAdjustmentRequestStateInput,
        output: IUpdateAdjustmentRequestStateOutputBoundary,
    ): Promise<void>;
}

export interface IUpdateAdjustmentRequestStateOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IUpdateAdjustmentRequestStateResponse): void;
}
