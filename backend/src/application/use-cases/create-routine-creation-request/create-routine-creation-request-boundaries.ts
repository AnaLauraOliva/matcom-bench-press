import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineCreationRequestResponse } from "../../models/routine-creation-request-response.js";

export interface ICreateRoutineCreationRequestInput {
    readonly actor: IUserActor;
    readonly message: string;
    readonly programIds: readonly number[];
}

export interface ICreateRoutineCreationRequestResponse {
    readonly request: IRoutineCreationRequestResponse;
}

export interface ICreateRoutineCreationRequestInputBoundary {
    execute(
        request: ICreateRoutineCreationRequestInput,
        output: ICreateRoutineCreationRequestOutputBoundary,
    ): Promise<void>;
}

export interface ICreateRoutineCreationRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: ICreateRoutineCreationRequestResponse): void;
}
