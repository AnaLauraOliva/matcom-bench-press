import type { IGenerateRoutineInput } from "../../../../domain/entities/routines/routine-generation.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";

export interface IGenerateRoutineRequest {
    readonly actor: IUserActor;
    readonly data: IGenerateRoutineInput;
}

export interface IGenerateRoutineResponse {
    readonly routine: IRoutineDetailsResponse;
}

export interface IGenerateRoutineInputBoundary {
    execute(
        request: IGenerateRoutineRequest,
        output: IGenerateRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IGenerateRoutineOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IGenerateRoutineResponse): void;
}
