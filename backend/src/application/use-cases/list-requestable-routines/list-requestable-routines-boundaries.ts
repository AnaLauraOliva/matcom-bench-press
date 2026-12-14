import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRequestOptionResponse } from "../../models/request-option-response.js";

export interface IListRequestableRoutinesRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
}

export interface IListRequestableRoutinesResponse {
    readonly clientId: number;
    readonly routines: readonly IRequestOptionResponse[];
}

export interface IListRequestableRoutinesInputBoundary {
    execute(
        request: IListRequestableRoutinesRequest,
        output: IListRequestableRoutinesOutputBoundary,
    ): Promise<void>;
}

export interface IListRequestableRoutinesOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListRequestableRoutinesResponse): void;
}
