import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdjustmentRequestResponse } from "../../models/adjustment-request-response.js";

export interface ICreateAdjustmentRequestInput {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly trainerId: number;
    readonly reason?: string | null;
}

export interface ICreateAdjustmentRequestResponse {
    readonly request: IAdjustmentRequestResponse;
}

export interface ICreateAdjustmentRequestInputBoundary {
    execute(
        request: ICreateAdjustmentRequestInput,
        output: ICreateAdjustmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface ICreateAdjustmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: ICreateAdjustmentRequestResponse): void;
}
