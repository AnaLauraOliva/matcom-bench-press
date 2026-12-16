import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IUserListFilters } from "../../gateways/user-list-gateway.js";
import type { IUserSummaryResponse } from "../../models/user-summary-response.js";

export interface IListUsersRequest {
    readonly actor: IUserActor;
    readonly filters: IUserListFilters;
}
export interface IListUsersResponse {
    readonly items: IUserSummaryResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}
export interface IListUsersInputBoundary {
    execute(request: IListUsersRequest, output: IListUsersOutputBoundary): Promise<void>;
}
export interface IListUsersOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListUsersResponse): void;
}
