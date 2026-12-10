import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IAcceptedRoutineResponse } from "../../models/accepted-routine-response.js";

export interface IAcceptRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
}

export interface IAcceptRoutineResponse {
    readonly routine: IAcceptedRoutineResponse;
}

export interface IAcceptRoutineInputBoundary {
    execute(
        request: IAcceptRoutineRequest,
        output: IAcceptRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IAcceptRoutineOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IAcceptRoutineResponse): void;
}
