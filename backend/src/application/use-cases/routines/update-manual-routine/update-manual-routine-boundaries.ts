import type { IManualRoutineInput } from "../../../../domain/entities/routines/routine-generation.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";

export interface IUpdateManualRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly data: IManualRoutineInput;
}

export interface IUpdateManualRoutineResponse {
    readonly routine: IRoutineDetailsResponse;
}

export interface IUpdateManualRoutineInputBoundary {
    execute(
        request: IUpdateManualRoutineRequest,
        output: IUpdateManualRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IUpdateManualRoutineOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IUpdateManualRoutineResponse): void;
}
