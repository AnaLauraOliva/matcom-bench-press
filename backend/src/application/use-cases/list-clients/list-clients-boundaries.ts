import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IClientFilters } from "../../gateways/client-gateway.js";
import type { IClientSummaryResponse } from "../../models/client-response.js";

export interface IListClientsRequest {
    readonly actor: IUserActor;
    readonly filters: IClientFilters;
}
export interface IListClientsResponse {
    readonly items: IClientSummaryResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}
export interface IListClientsInputBoundary {
    execute(request: IListClientsRequest, output: IListClientsOutputBoundary): Promise<void>;
}
export interface IListClientsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListClientsResponse): void;
}
