import { ILocationData } from "../../../domain/entities/location.js";
import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { ILocationExtendedResponse } from "../../models/create-location-response.js";

export interface ICreateLocationRequest {
    readonly actor: IUserActor;
    readonly data: ILocationData;
}

export interface ICreateLocationResponse {
    readonly location: ILocationExtendedResponse;
}

export interface ICreateLocationInputBoundary {
    execute(
        request: ICreateLocationRequest,
        output: ICreateLocationOutputBoundary,
    ): Promise<void>;
}

export interface ICreateLocationOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: ICreateLocationResponse): void;
}
