import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { ILocationFilters } from "../../../gateways/locations/location-gateway.js";
import { ILocationExtendedResponse } from "../../../models/locations/create-location-response.js";

export interface IListLocationsRequest {
    readonly actor: IUserActor;
    readonly filters: ILocationFilters;
    readonly page: number;
    readonly limit: number;
}

export interface IListLocationsResponse {
    readonly items: readonly ILocationExtendedResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}

export interface IListLocationsInputBoundary {
    execute(
        request: IListLocationsRequest,
        output: IListLocationsOutputBoundary,
    ): Promise<void>;
}

export interface IListLocationsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListLocationsResponse): void;
}
