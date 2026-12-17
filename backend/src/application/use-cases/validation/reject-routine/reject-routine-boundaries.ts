import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IRejectedRoutineResponse } from "../../../models/validation/rejected-routine-response.js";

export interface IRejectRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly observations: string;
}

export interface IRejectRoutineResponse {
    readonly routine: IRejectedRoutineResponse;
}

export interface IRejectRoutineInputBoundary {
    execute(
        request: IRejectRoutineRequest,
        output: IRejectRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IRejectRoutineOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IRejectRoutineResponse): void;
}
