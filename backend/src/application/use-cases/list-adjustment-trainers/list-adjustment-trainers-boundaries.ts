import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdjustmentTrainerOptionResponse } from "../../models/adjustment-request-response.js";

export interface IListAdjustmentTrainersRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
}

export interface IListAdjustmentTrainersResponse {
    readonly routineId: number;
    readonly trainers: readonly IAdjustmentTrainerOptionResponse[];
}

export interface IListAdjustmentTrainersInputBoundary {
    execute(
        request: IListAdjustmentTrainersRequest,
        output: IListAdjustmentTrainersOutputBoundary,
    ): Promise<void>;
}

export interface IListAdjustmentTrainersOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListAdjustmentTrainersResponse): void;
}
