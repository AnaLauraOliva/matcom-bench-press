import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IAcceptedRoutineResponse } from "../../../models/validation/accepted-routine-response.js";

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
