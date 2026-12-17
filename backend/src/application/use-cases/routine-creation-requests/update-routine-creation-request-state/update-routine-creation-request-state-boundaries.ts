import type { RoutineCreationRequestTargetState } from "../../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineCreationRequestResponse } from "../../../models/routine-creation-requests/routine-creation-request-response.js";

export interface IUpdateRoutineCreationRequestStateInput {
    readonly actor: IUserActor;
    readonly requestId: number;
    readonly state: RoutineCreationRequestTargetState;
}

export interface IUpdateRoutineCreationRequestStateResponse {
    readonly request: IRoutineCreationRequestResponse;
}

export interface IUpdateRoutineCreationRequestStateInputBoundary {
    execute(
        request: IUpdateRoutineCreationRequestStateInput,
        output: IUpdateRoutineCreationRequestStateOutputBoundary,
    ): Promise<void>;
}

export interface IUpdateRoutineCreationRequestStateOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(
        response: IUpdateRoutineCreationRequestStateResponse,
    ): void;
}
