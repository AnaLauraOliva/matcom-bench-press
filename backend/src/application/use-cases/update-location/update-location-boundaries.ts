import { LocationChanges } from "../../../domain/entities/location.js";
import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { ILocationExtendedResponse } from "../../models/create-location-response.js";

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
