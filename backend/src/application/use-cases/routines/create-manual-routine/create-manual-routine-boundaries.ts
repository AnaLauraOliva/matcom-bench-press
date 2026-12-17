import type {
    IManualRoutineInput,
} from "../../../../domain/entities/routines/routine-generation.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";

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
