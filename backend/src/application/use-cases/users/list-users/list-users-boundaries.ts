import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IUserListFilters } from "../../../gateways/users/user-list-gateway.js";
import type { IUserSummaryResponse } from "../../../models/users/user-summary-response.js";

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
