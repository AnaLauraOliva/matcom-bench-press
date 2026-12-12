import type {
    IManualRoutineInput,
} from "../../../domain/entities/routine-generation.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineDetailsResponse } from "../../models/routine-details-response.js";

export interface ICreateManualRoutineRequest {
    readonly actor: IUserActor;
    readonly data: IManualRoutineInput;
}

export interface ICreateManualRoutineResponse {
    readonly routine: IRoutineDetailsResponse;
}

export interface ICreateManualRoutineInputBoundary {
    execute(
        request: ICreateManualRoutineRequest,
        output: ICreateManualRoutineOutputBoundary,
    ): Promise<void>;
}

export interface ICreateManualRoutineOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: ICreateManualRoutineResponse): void;
}
