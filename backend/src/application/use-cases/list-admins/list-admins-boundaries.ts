import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdminFilters } from "../../gateways/admin-gateway.js";
import type { IAdminSummaryResponse } from "../../models/admin-response.js";

export interface IListAdminsRequest {
    readonly actor: IUserActor;
    readonly filters: IAdminFilters;
}
export interface IListAdminsResponse {
    readonly items: IAdminSummaryResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}
export interface IListAdminsInputBoundary {
    execute(request: IListAdminsRequest, output: IListAdminsOutputBoundary): Promise<void>;
}
export interface IListAdminsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListAdminsResponse): void;
}
