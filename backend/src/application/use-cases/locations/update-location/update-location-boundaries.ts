import { LocationChanges } from "../../../../domain/entities/locations/location.js";
import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { ILocationExtendedResponse } from "../../../models/locations/create-location-response.js";

export interface IUpdateLocationRequest {
    readonly actor: IUserActor;
    readonly locationId: number;
    readonly changes: LocationChanges;
}

export interface IUpdateLocationResponse {
    readonly location: ILocationExtendedResponse;
}

export interface IUpdateLocationInputBoundary {
    execute(
        request: IUpdateLocationRequest,
        output: IUpdateLocationOutputBoundary,
    ): Promise<void>;
}
export interface IUpdateLocationOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IUpdateLocationResponse): void;
}
