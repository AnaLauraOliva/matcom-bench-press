import type { IGenerateRoutineInput } from "../../../domain/entities/routine-generation.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineDetailsResponse } from "../../models/routine-details-response.js";

export interface IRegenerateRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly data: IGenerateRoutineInput;
}

export interface IRegenerateRoutineResponse {
    readonly routine: IRoutineDetailsResponse;
}

export interface IRegenerateRoutineInputBoundary {
    execute(
        request: IRegenerateRoutineRequest,
        output: IRegenerateRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IRegenerateRoutineOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IRegenerateRoutineResponse): void;
}
