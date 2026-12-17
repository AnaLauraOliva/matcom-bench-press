import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRequestableRoutineResponse } from "../../../models/assignments/requestable-routine-response.js";

export interface IListRequestableRoutinesRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
}

export interface IListRequestableRoutinesResponse {
    readonly clientId: number;
    readonly routines: readonly IRequestableRoutineResponse[];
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
