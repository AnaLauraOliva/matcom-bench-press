import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineAssignmentRequestResponse } from "../../../models/assignments/routine-assignment-request-response.js";

export interface ICreateRoutineAssignmentRequestRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
    readonly routineId: number;
}

export interface ICreateRoutineAssignmentRequestResponse {
    readonly request: IRoutineAssignmentRequestResponse;
}

export interface ICreateRoutineAssignmentRequestInputBoundary {
    execute(
        request: ICreateRoutineAssignmentRequestRequest,
        output: ICreateRoutineAssignmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface ICreateRoutineAssignmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(
        response: ICreateRoutineAssignmentRequestResponse,
    ): void;
}
