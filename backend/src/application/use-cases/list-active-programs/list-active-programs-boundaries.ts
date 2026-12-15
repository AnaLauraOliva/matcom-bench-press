import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRequestOptionResponse } from "../../models/request-option-response.js";

export interface IListActiveProgramsRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
}

export interface IListActiveProgramsResponse {
    readonly clientId: number;
    readonly programs: readonly IRequestOptionResponse[];
}

export interface IListActiveProgramsInputBoundary {
    execute(
        request: IListActiveProgramsRequest,
        output: IListActiveProgramsOutputBoundary,
    ): Promise<void>;
}

export interface IListActiveProgramsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListActiveProgramsResponse): void;
}
