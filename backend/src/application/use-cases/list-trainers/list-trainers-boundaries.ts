import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { ITrainerFilters } from "../../gateways/trainer-gateway.js";
import type { ITrainerSummaryResponse } from "../../models/trainer-response.js";

export interface IListTrainersRequest {
    readonly actor: IUserActor;
    readonly filters: ITrainerFilters;
}
export interface IListTrainersResponse {
    readonly items: ITrainerSummaryResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}
export interface IListTrainersInputBoundary {
    execute(request: IListTrainersRequest, output: IListTrainersOutputBoundary): Promise<void>;
}
export interface IListTrainersOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListTrainersResponse): void;
}
